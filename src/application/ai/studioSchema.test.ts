/**
 * Unit tests for the unified studio schema validator.
 * Run with: `pnpm test` (vitest).
 */

import { describe, expect, it } from 'vitest';
import {
  parseAndValidateStudio,
  validateStudio,
  validateMarketStudyOutput,
  validateNamingOutput,
  validateCoversOutput,
  validateAdCopy,
  type StudioValidationError,
  type StudioValidationResult,
} from './studioSchema';
import {
  COVER_ANGLES,
  LANDING_SECTIONS,
  COPY_ANGLES,
  type UnifiedStudio,
  type StudioAdCopyAngle,
} from '@/types';

/** Narrow helper: returns the error if the result is a failure, else `null`. */
function errorOf(result: StudioValidationResult): StudioValidationError | null {
  if (result.ok === false) return result.error;
  return null;
}

/** A complete, valid `UnifiedStudio` JSON used as a fixture baseline. */
function buildValidStudio(): UnifiedStudio {
  return {
    schemaVersion: 1,
    product: {
      name: 'Licuadora X',
      chosenName: 'TurboMix Pro',
      chosenPromise: 'Batidos perfectos en 30 segundos',
    },
    market: {
      painPoint: 'Hacer batidos toma mucho tiempo y deja grumos',
      dreamOutcome: 'Tomar un batido cremoso cada mañana sin esfuerzo',
      buyerAvatar: 'Madre ocupada, 30-45, busca soluciones prácticas',
      strata: 'Estratos 3 y 4 en ciudades principales',
      localSlang: ['pilas', 'berraco', 'chévere'],
      fears: ['Que se dañe rápido', 'Que no tenga garantía'],
      objections: ['Es cara', 'No sé si la necesito'],
      marketAngle: 'Ahorra tiempo en la cocina con resultados profesionales',
      verdict: 'Viable — producto con demanda recurrente',
    },
    assets: [
      { angle: 'Beneficio Específico', scene: 'Mujer en cocina moderna', sampleContext: 'Tono cálido, motivador', script: '[corte] Batidos en 30 segundos [fin]' },
      { angle: 'Emocional', scene: 'Familia sonriendo', sampleContext: 'Tono emotivo, íntimo', script: '[corte] Momentos que importan [fin]' },
      { angle: 'Comparación', scene: 'Lado a lado con otra licuadora', sampleContext: 'Tono informativo', script: '[corte] La diferencia es clara [fin]' },
      { angle: 'Validación', scene: 'Reviews superpuestos', sampleContext: 'Tono confiable', script: '[corte] +5000 clientes felices [fin]' },
      { angle: 'Testimonio', scene: 'Cliente real usando el producto', sampleContext: 'Tono auténtico', script: '[corte] Me cambió la mañana [fin]' },
    ],
    covers: [
      { angle: 'Beneficio Específico', trigger: 'Velocidad', composition: 'A', headline: 'Batidos en 30s', imagePrompt: 'Mujer sonriendo batiendo en cocina' },
      { angle: 'Emocional', trigger: 'Familia', composition: 'B', headline: 'Momentos que importan', imagePrompt: 'Familia feliz en cocina' },
      { angle: 'Comparación', trigger: 'Diferencia', composition: 'C', headline: 'La diferencia es clara', imagePrompt: 'Dos licuadoras lado a lado' },
      { angle: 'Validación', trigger: 'Prueba social', composition: 'D', headline: '5000 clientes felices', imagePrompt: 'Fila de reviews superpuestos' },
      { angle: 'Testimonio', trigger: 'Historia real', composition: 'E', headline: 'Me cambió la mañana', imagePrompt: 'Persona real usando licuadora' },
    ],
    adCopy: buildValidAdCopyAngles(),
    landing: [
      { section: 'Above the Fold', copy: 'Hero principal con CTA', visualSuggestion: 'Foto del producto' },
      { section: 'Agitación del Dolor', copy: 'Identifica el problema', visualSuggestion: 'Imagen de frustración' },
      { section: 'Solución + Demostración', copy: 'Muestra el producto', visualSuggestion: 'GIF del producto' },
      { section: 'Autoridad Técnica', copy: 'Datos técnicos', visualSuggestion: 'Infografía técnica' },
      { section: 'Tabla Comparativa', copy: 'Comparación con competencia', visualSuggestion: 'Tabla visual' },
      { section: 'Prueba Social', copy: 'Reviews y testimonios', visualSuggestion: 'Carrusel de reviews' },
      { section: 'Cierre + FAQ + CTA', copy: 'Cierra la venta', visualSuggestion: 'Botón de compra destacado' },
    ],
  };
}

/** Build a valid adCopy array for reuse in fixtures. */
function buildValidAdCopyAngles(): import('@/types').StudioAdCopyAngle[] {
  return COPY_ANGLES.map(angle => ({
    angle,
    metaCopy: `Meta ${angle}`,
    tiktokCopy: `TikTok ${angle}`,
  }));
}

describe('parseAndValidateStudio — happy path', () => {
  it('accepts a fully valid object', () => {
    const result = parseAndValidateStudio(buildValidStudio());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.studio.product.chosenName).toBe('TurboMix Pro');
    expect(result.studio.covers).toHaveLength(5);
    expect(result.studio.landing).toHaveLength(7);
  });

  it('accepts a JSON string that parses to a valid object', () => {
    const result = parseAndValidateStudio(JSON.stringify(buildValidStudio()));
    expect(result.ok).toBe(true);
  });

  it('accepts an optional imagePromptEn in covers', () => {
    const studio = buildValidStudio();
    studio.covers[0].imagePromptEn = 'Woman smiling while blending in modern kitchen';
    const result = parseAndValidateStudio(studio);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.studio.covers[0].imagePromptEn).toBe(
      'Woman smiling while blending in modern kitchen'
    );
  });
});

describe('parseAndValidateStudio — JSON parsing failures', () => {
  it('returns parse_error for malformed JSON', () => {
    const error = errorOf(parseAndValidateStudio('{ not valid json'));
    expect(error?.kind).toBe('parse_error');
  });

  it('returns parse_error with a descriptive message', () => {
    const error = errorOf(parseAndValidateStudio('{'));
    expect(error?.kind).toBe('parse_error');
    if (error && error.kind === 'parse_error') {
      expect(error.message.length).toBeGreaterThan(0);
    }
  });
});

describe('parseAndValidateStudio — root shape failures', () => {
  it('rejects null', () => {
    expect(validateStudio(null).ok).toBe(false);
  });

  it('rejects arrays at the root', () => {
    const result = validateStudio([1, 2, 3]);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('not_an_object');
    }
  });

  it('rejects strings at the root', () => {
    const result = validateStudio('hola');
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('not_an_object');
    }
  });

  it('rejects unsupported schemaVersion', () => {
    const studio = buildValidStudio();
    (studio as unknown as { schemaVersion: number }).schemaVersion = 2;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('unsupported_schema_version');
  });

  it('rejects missing schemaVersion', () => {
    const studio = { product: {}, market: {}, assets: [], covers: [], landing: [] };
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('unsupported_schema_version');
  });
});

describe('parseAndValidateStudio — product section', () => {
  it('rejects missing name', () => {
    const studio = buildValidStudio();
    delete (studio.product as Partial<typeof studio.product>).name;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('missing_field');
    if (error && error.kind === 'missing_field') {
      expect(error.path).toBe('name');
    }
  });

  it('rejects empty chosenName', () => {
    const studio = buildValidStudio();
    studio.product.chosenName = '   ';
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('empty_string');
  });

  it('rejects non-string chosenPromise', () => {
    const studio = buildValidStudio();
    (studio.product as unknown as { chosenPromise: number }).chosenPromise = 42;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_type');
  });
});

describe('parseAndValidateStudio — market section', () => {
  it('rejects empty localSlang array', () => {
    const studio = buildValidStudio();
    studio.market.localSlang = [];
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_count');
    if (error && error.kind === 'wrong_count') {
      expect(error.path).toBe('localSlang');
    }
  });

  it('rejects non-string entries inside fears', () => {
    const studio = buildValidStudio();
    (studio.market as unknown as { fears: unknown[] }).fears = ['miedo 1', 42, 'miedo 3'];
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_type');
    if (error && error.kind === 'wrong_type') {
      expect(error.path).toBe('fears[1]');
    }
  });

  it('rejects missing verdict', () => {
    const studio = buildValidStudio();
    delete (studio.market as Partial<typeof studio.market>).verdict;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('missing_field');
    if (error && error.kind === 'missing_field') {
      expect(error.path).toBe('verdict');
    }
  });
});

describe('parseAndValidateStudio — assets section', () => {
  it('rejects when there are not exactly 5 angles', () => {
    const studio = buildValidStudio();
    studio.assets = studio.assets.slice(0, 4);
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_count');
    if (error && error.kind === 'wrong_count') {
      expect(error.path).toBe('assets');
      expect(error.got).toBe(4);
    }
  });

  it('rejects a non-object inside the assets array', () => {
    const studio = buildValidStudio();
    (studio.assets as unknown[])[2] = 'no soy objeto';
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_type');
    if (error && error.kind === 'wrong_type') {
      expect(error.path).toBe('assets[2]');
    }
  });

  it('rejects when an asset angle is missing its script', () => {
    const studio = buildValidStudio();
    delete (studio.assets[0] as Partial<typeof studio.assets[0]>).script;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('missing_field');
    if (error && error.kind === 'missing_field') {
      expect(error.path).toBe('assets[0].script');
    }
  });
});

describe('parseAndValidateStudio — covers section', () => {
  it('rejects when there are not exactly 5 covers', () => {
    const studio = buildValidStudio();
    studio.covers.push(studio.covers[0]);
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_count');
    if (error && error.kind === 'wrong_count') {
      expect(error.path).toBe('covers');
    }
  });

  it('rejects an angle that is not in COVER_ANGLES', () => {
    const studio = buildValidStudio();
    (studio.covers[0] as unknown as { angle: string }).angle = 'Inventado';
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('invalid_enum');
    if (error && error.kind === 'invalid_enum') {
      expect(error.path).toBe('covers[0].angle');
      expect(error.allowed).toEqual([...COVER_ANGLES]);
    }
  });

  it('rejects a composition outside A–E', () => {
    const studio = buildValidStudio();
    (studio.covers[0] as unknown as { composition: string }).composition = 'Z';
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('invalid_enum');
    if (error && error.kind === 'invalid_enum') {
      expect(error.path).toBe('covers[0].composition');
    }
  });

  it('rejects a headline with more than 5 words', () => {
    const studio = buildValidStudio();
    studio.covers[0].headline = 'uno dos tres cuatro cinco seis';
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_length');
    if (error && error.kind === 'wrong_length') {
      expect(error.path).toBe('covers[0].headline');
      expect(error.got).toBe(6);
      expect(error.max).toBe(5);
    }
  });

  it('accepts a headline with exactly 5 words', () => {
    const studio = buildValidStudio();
    studio.covers[0].headline = 'uno dos tres cuatro cinco';
    const result = parseAndValidateStudio(studio);
    expect(result.ok).toBe(true);
  });

  it('rejects a duplicate angle across covers', () => {
    const studio = buildValidStudio();
    studio.covers[1].angle = studio.covers[0].angle;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_count');
    if (error && error.kind === 'wrong_count') {
      expect(error.path).toBe('covers[1].angle');
    }
  });

  it('rejects a non-string imagePromptEn', () => {
    const studio = buildValidStudio();
    (studio.covers[0] as unknown as { imagePromptEn: number }).imagePromptEn = 123;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_type');
    if (error && error.kind === 'wrong_type') {
      expect(error.path).toBe('covers[0].imagePromptEn');
    }
  });
});

describe('parseAndValidateStudio — landing section', () => {
  it('rejects when there are not exactly 7 sections', () => {
    const studio = buildValidStudio();
    studio.landing = studio.landing.slice(0, 6);
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_count');
    if (error && error.kind === 'wrong_count') {
      expect(error.path).toBe('landing');
    }
  });

  it('rejects a section not in LANDING_SECTIONS', () => {
    const studio = buildValidStudio();
    (studio.landing[0] as unknown as { section: string }).section = 'Otra cosa';
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('invalid_enum');
    if (error && error.kind === 'invalid_enum') {
      expect(error.path).toBe('landing[0].section');
      expect(error.allowed).toEqual([...LANDING_SECTIONS]);
    }
  });

  it('rejects a duplicate section across landing', () => {
    const studio = buildValidStudio();
    studio.landing[1].section = studio.landing[0].section;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('wrong_count');
    if (error && error.kind === 'wrong_count') {
      expect(error.path).toBe('landing[1].section');
    }
  });

  it('rejects missing visualSuggestion', () => {
    const studio = buildValidStudio();
    delete (studio.landing[0] as Partial<typeof studio.landing[0]>).visualSuggestion;
    const error = errorOf(parseAndValidateStudio(studio));
    expect(error?.kind).toBe('missing_field');
    if (error && error.kind === 'missing_field') {
      expect(error.path).toBe('landing[0].visualSuggestion');
    }
  });
});

describe('validateMarketStudyOutput', () => {
  it('accepts a market insight with marketAngle', () => {
    const result = validateMarketStudyOutput({
      marketAngle: 'Ahorra tiempo',
      painPoint: 'Dolor',
    });
    expect(result.ok).toBe(true);
  });

  it('rejects an empty insight object', () => {
    const result = validateMarketStudyOutput({});
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('marketInsight');
    }
  });

  it('rejects a missing marketAngle', () => {
    const result = validateMarketStudyOutput({
      painPoint: 'Dolor',
      verdict: 'Viable',
    } as import('@/types').MarketInsight);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('marketAngle');
    }
  });

  it('rejects a whitespace-only marketAngle', () => {
    const result = validateMarketStudyOutput({
      marketAngle: '   ',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('marketAngle');
    }
  });
});

describe('validateNamingOutput', () => {
  it('accepts exactly five options with promises of 7 words or fewer', () => {
    const result = validateNamingOutput([
      { name: 'One™', promise: 'Promesa corta' },
      { name: 'Two™', promise: 'Una promesa de siete palabras exactas' },
      { name: 'Three™', promise: 'Otra promesa' },
      { name: 'Four™', promise: 'Más beneficios' },
      { name: 'Five™', promise: 'Resultado soñado' },
    ]);
    expect(result.ok).toBe(true);
  });

  it('rejects fewer than five options', () => {
    const result = validateNamingOutput([
      { name: 'One™', promise: 'Promesa' },
      { name: 'Two™', promise: 'Promesa' },
    ]);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('count');
    }
  });

  it('rejects more than five options', () => {
    const result = validateNamingOutput([
      { name: 'One™', promise: 'Promesa' },
      { name: 'Two™', promise: 'Promesa' },
      { name: 'Three™', promise: 'Promesa' },
      { name: 'Four™', promise: 'Promesa' },
      { name: 'Five™', promise: 'Promesa' },
      { name: 'Six™', promise: 'Promesa' },
    ]);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('count');
    }
  });

  it('rejects a promise with more than seven words', () => {
    const result = validateNamingOutput([
      { name: 'One™', promise: 'Esta promesa tiene demasiadas palabras para ser aceptada' },
      { name: 'Two™', promise: 'Promesa' },
      { name: 'Three™', promise: 'Promesa' },
      { name: 'Four™', promise: 'Promesa' },
      { name: 'Five™', promise: 'Promesa' },
    ]);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('options[0].promise');
    }
  });

  it('rejects an empty promise', () => {
    const result = validateNamingOutput([
      { name: 'One™', promise: '' },
      { name: 'Two™', promise: 'Promesa' },
      { name: 'Three™', promise: 'Promesa' },
      { name: 'Four™', promise: 'Promesa' },
      { name: 'Five™', promise: 'Promesa' },
    ]);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('options[0].promise');
    }
  });
});

describe('validateCoversOutput', () => {
  function buildCovers(overrides: Partial<import('@/types').StudioCoverSpec>[] = []): import('@/types').StudioCoverSpec[] {
    const base = [
      { angle: 'Beneficio Específico' as const, trigger: 'Curiosidad', composition: 'A' as const, headline: 'Cose recto ya', imagePrompt: 'ES 1', imagePromptEn: 'EN 1' },
      { angle: 'Emocional' as const, trigger: 'Transformación', composition: 'C' as const, headline: 'Paz al coser', imagePrompt: 'ES 2', imagePromptEn: 'EN 2' },
      { angle: 'Comparación' as const, trigger: 'Contraste', composition: 'E' as const, headline: 'Antes y ahora', imagePrompt: 'ES 3', imagePromptEn: 'EN 3' },
      { angle: 'Validación' as const, trigger: 'Autoridad', composition: 'B' as const, headline: 'Más de 5 mil', imagePrompt: 'ES 4', imagePromptEn: 'EN 4' },
      { angle: 'Testimonio' as const, trigger: 'Prueba social', composition: 'D' as const, headline: 'Clientas felices', imagePrompt: 'ES 5', imagePromptEn: 'EN 5' },
    ];
    return base.map((cover, i) => ({ ...cover, ...(overrides[i] || {}) }));
  }

  it('accepts exactly 5 valid covers with bilingual prompts', () => {
    const result = validateCoversOutput(buildCovers());
    expect(result.ok).toBe(true);
  });

  it('rejects fewer than 5 covers', () => {
    const result = validateCoversOutput(buildCovers().slice(0, 3));
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('count');
    }
  });

  it('rejects more than 5 covers', () => {
    const result = validateCoversOutput([...buildCovers(), ...buildCovers()]);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('count');
    }
  });

  it('rejects a headline with more than 5 words', () => {
    const result = validateCoversOutput(buildCovers([{ headline: 'una dos tres cuatro cinco seis' }]));
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('covers[0].headline');
    }
  });

  it('rejects a missing imagePromptEn', () => {
    const result = validateCoversOutput(buildCovers([{ imagePromptEn: undefined }]));
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('covers[0].imagePromptEn');
    }
  });

  it('rejects an invalid angle', () => {
    const result = validateCoversOutput(buildCovers([{ angle: 'Inventado' as any }]));
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.field).toBe('covers[0].angle');
    }
  });
});

describe('validateAdCopy', () => {
  function buildValidAdCopy(): StudioAdCopyAngle[] {
    return COPY_ANGLES.map(angle => ({
      angle,
      metaCopy: `Meta ${angle}`,
      tiktokCopy: `TikTok ${angle}`,
    }));
  }

  function adCopyError(result: ReturnType<typeof validateAdCopy>) {
    return result.ok === false ? result.error : null;
  }

  it('accepts exactly five valid canonical angles', () => {
    expect(validateAdCopy(buildValidAdCopy()).ok).toBe(true);
  });

  it('rejects wrong angle count', () => {
    expect(adCopyError(validateAdCopy(buildValidAdCopy().slice(0, 3)))?.kind).toBe('wrong_count');
    expect(adCopyError(validateAdCopy([...buildValidAdCopy(), ...buildValidAdCopy()]))?.kind).toBe('wrong_count');
  });

  it('rejects unknown and duplicate angles', () => {
    const unknown = buildValidAdCopy();
    (unknown[0] as unknown as { angle: string }).angle = 'Inventado';
    expect(adCopyError(validateAdCopy(unknown))?.kind).toBe('invalid_enum');

    const duplicate = buildValidAdCopy();
    duplicate[1].angle = duplicate[0].angle;
    expect(adCopyError(validateAdCopy(duplicate))?.kind).toBe('wrong_count');
  });

  it('rejects empty platform copy', () => {
    const emptyMeta = buildValidAdCopy();
    emptyMeta[2].metaCopy = '   ';
    expect(adCopyError(validateAdCopy(emptyMeta))?.kind).toBe('empty_string');

    const emptyTiktok = buildValidAdCopy();
    emptyTiktok[4].tiktokCopy = '';
    expect(adCopyError(validateAdCopy(emptyTiktok))?.kind).toBe('empty_string');
  });

  it('rejects malformed arrays', () => {
    expect(adCopyError(validateAdCopy(['not an object'] as unknown as StudioAdCopyAngle[]))?.kind).toBe('wrong_count');
    expect(adCopyError(validateAdCopy({} as unknown as StudioAdCopyAngle[]))?.kind).toBe('wrong_type');
  });
});

describe('parseAndValidateStudio — adCopy section', () => {
  it('accepts five valid adCopy angles', () => {
    const studio = buildValidStudio();
    const result = parseAndValidateStudio(studio);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.studio.adCopy).toHaveLength(5);
    expect(result.studio.adCopy[0].angle).toBe('Beneficio Específico');
  });

  it('rejects wrong count and missing adCopy', () => {
    const short = buildValidStudio();
    short.adCopy = short.adCopy!.slice(0, 2);
    expect(errorOf(parseAndValidateStudio(short))?.kind).toBe('wrong_count');

    const missing = buildValidStudio();
    delete missing.adCopy;
    expect(errorOf(parseAndValidateStudio(missing))?.kind).toBe('missing_field');
  });
});
