/**
 * Tests for the legacy migration. The migration is a "best-effort recovery"
 * of fields that are recoverable from the legacy per-stage strings. It must
 * be safe to run on every load: idempotent, non-destructive, and never
 * throws.
 */

import { describe, expect, it } from 'vitest';
import { migrateLegacyAiResults } from './studioMigration';
import type { AiGeneratedContent, ProductLaunch } from '@/types';

function buildLaunch(overrides: Partial<ProductLaunch> = {}): ProductLaunch {
  return {
    id: 1,
    productName: 'Licuadora X',
    analysisId: 0,
    store: 'Mi Tienda',
    campaignName: '',
    adAccount: '',
    assignee: '',
    startDate: new Date().toISOString(),
    status: 'en_desarrollo',
    stages: [],
    totalCost: 0,
    country: 'Colombia',
    stockVerified: true,
    supplierConfirmed: true,
    log: [],
    ...overrides,
  };
}

function buildAiResults(overrides: Partial<AiGeneratedContent> = {}): AiGeneratedContent {
  return {
    naming: '',
    mercado: '',
    assets: '',
    covers: '',
    landing: '',
    ...overrides,
  };
}

describe('migrateLegacyAiResults — early returns', () => {
  it('returns the launch unchanged when there is no aiResults at all', () => {
    const launch = buildLaunch();
    const result = migrateLegacyAiResults(launch);
    expect(result).toBe(launch);
  });

  it('returns the launch unchanged when aiResults is empty', () => {
    const launch = buildLaunch({ aiResults: buildAiResults() });
    const result = migrateLegacyAiResults(launch);
    expect(result).toBe(launch);
  });

  it('returns the launch unchanged when studio is already set', () => {
    const studio = { schemaVersion: 1 as const, product: { name: 'x', chosenName: 'y', chosenPromise: 'z' }, market: {} as never, assets: [], covers: [], landing: [] };
    const launch = buildLaunch({
      studio,
      aiResults: buildAiResults({
        mercado: 'legacy market that should be ignored',
      }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result).toBe(launch);
    // Critical: marketInsight was NOT overridden by the legacy data.
    expect(result.marketInsight).toBeUndefined();
  });
});

describe('migrateLegacyAiResults — market insight extraction', () => {
  it('lifts painPoint, dreamOutcome, buyerAvatar, etc. from the mercado string', () => {
    const mercado = [
      '### 🕵️‍♂️ REPORTE',
      '',
      '#### 🧠 1. DEMANDA',
      '- **El Dolor:** Coser torcido arruina la prenda',
      '- **La Solución Real:** Acabado profesional siempre',
      '',
      '#### 👤 2. BUYER PERSONA',
      '- **Avatar:** Madre costurera, 35-50',
      '- **Estrato:** 3-4',
      '- **Jerga:** pilas, chévere',
      '- **Miedos:** Que no sirva',
      '- **Objeciones:** Es caro',
      '',
      '#### 🎯 3. VEREDICTO',
      '- **Estado:** Viable',
      '- **Ángulo:** Ahorra tiempo',
    ].join('\n');

    const launch = buildLaunch({ aiResults: buildAiResults({ mercado }) });
    const result = migrateLegacyAiResults(launch);

    expect(result.marketInsight?.painPoint).toBe('Coser torcido arruina la prenda');
    expect(result.marketInsight?.dreamOutcome).toBe('Acabado profesional siempre');
    expect(result.marketInsight?.buyerAvatar).toBe('Madre costurera, 35-50');
    expect(result.marketInsight?.buyerStrata).toBe('3-4');
    expect(result.marketInsight?.localSlang).toContain('pilas');
    expect(result.marketInsight?.fears).toContain('Que no sirva');
    expect(result.marketInsight?.objections).toContain('Es caro');
    expect(result.marketInsight?.sellingAngle).toBe('Ahorra tiempo');
    expect(result.marketInsight?.verdict).toBe('Viable');
  });

  it('merges with existing marketInsight instead of replacing it', () => {
    const mercado = '- **El Dolor:** nuevo dolor\n- **Avatar:** nuevo avatar';
    const launch = buildLaunch({
      marketInsight: { verdict: 'already set' },
      aiResults: buildAiResults({ mercado }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.marketInsight?.verdict).toBe('already set');
    expect(result.marketInsight?.painPoint).toBe('nuevo dolor');
    expect(result.marketInsight?.buyerAvatar).toBe('nuevo avatar');
  });

  it('ignores legacy mercado when parseMarketInsight returns nothing', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({ mercado: 'lorem ipsum sin estructura' }),
    });
    const result = migrateLegacyAiResults(launch);
    // The launch itself is unchanged (the no-op rollback path).
    expect(result).toBe(launch);
  });
});

describe('migrateLegacyAiResults — naming extraction', () => {
  it('lifts the first name and promise from the naming string', () => {
    const naming = [
      '1. TurboMix Pro - Batidos en 30 segundos',
      '2. TurboMix Plus - Batidos perfectos siempre',
      '3. TurboMix Max - Batidos sin esfuerzo',
    ].join('\n');

    const launch = buildLaunch({ aiResults: buildAiResults({ naming }) });
    const result = migrateLegacyAiResults(launch);
    expect(result.chosenName).toBe('TurboMix Pro');
    expect(result.chosenPromise).toBe('Batidos en 30 segundos');
  });

  it('does not overwrite chosenName/chosenPromise that are already set', () => {
    const naming = '1. Otro Nombre - Otra promesa';
    const launch = buildLaunch({
      chosenName: 'YA EXISTE',
      chosenPromise: 'YA EXISTE',
      aiResults: buildAiResults({ naming }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.chosenName).toBe('YA EXISTE');
    expect(result.chosenPromise).toBe('YA EXISTE');
  });

  it('handles naming strings that do not match the expected format', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({ naming: 'garbage without numbers' }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.chosenName).toBeUndefined();
    expect(result.chosenPromise).toBeUndefined();
  });
});

describe('migrateLegacyAiResults — log entry', () => {
  it('appends a migration log entry when something was extracted', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({ naming: '1. Nombre - Promesa' }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.log).toHaveLength(1);
    expect(result.log[0].action).toBe('Migración legacy');
    expect(result.log[0].detail).toContain('extraídos');
  });

  it('does NOT append a log entry on the no-op rollback path', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({ mercado: 'unparseable garbage' }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.log).toHaveLength(0);
  });

  it('preserves the original log entries', () => {
    const launch = buildLaunch({
      log: [
        {
          date: '2024-01-01T00:00:00.000Z',
          action: 'Item completado',
          detail: 'Algo pasó antes',
        },
      ],
      aiResults: buildAiResults({ naming: '1. Nombre - Promesa' }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.log).toHaveLength(2);
    expect(result.log[0].action).toBe('Item completado');
    expect(result.log[1].action).toBe('Migración legacy');
  });
});

describe('migrateLegacyAiResults — idempotency', () => {
  it('is safe to call twice: the second call is a no-op', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({ naming: '1. Nombre - Promesa' }),
    });
    const first = migrateLegacyAiResults(launch);
    const second = migrateLegacyAiResults(first);
    expect(second.log).toHaveLength(1); // log entry was added once, not twice
    expect(second.chosenName).toBe('Nombre');
  });

  it('after migration, calling again does not duplicate the log entry', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({
        naming: '1. Nombre - Promesa',
        mercado: '- **El Dolor:** dolor\n- **Ángulo:** angulo',
      }),
    });
    const first = migrateLegacyAiResults(launch);
    const second = migrateLegacyAiResults(first);
    expect(second.log).toHaveLength(1);
  });
});

describe('migrateLegacyAiResults — combined legacy data', () => {
  it('extracts both naming and market insight in one pass', () => {
    const launch = buildLaunch({
      aiResults: buildAiResults({
        naming: '1. TurboMix Pro - Batidos perfectos',
        mercado: '- **El Dolor:** Batidos con grumos\n- **Ángulo:** textura perfecta',
      }),
    });
    const result = migrateLegacyAiResults(launch);
    expect(result.chosenName).toBe('TurboMix Pro');
    expect(result.chosenPromise).toBe('Batidos perfectos');
    expect(result.marketInsight?.painPoint).toBe('Batidos con grumos');
    expect(result.marketInsight?.sellingAngle).toBe('textura perfecta');
    expect(result.log).toHaveLength(1);
  });
});
