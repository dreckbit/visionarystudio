import { describe, it, expect } from 'vitest';
import {
  marketResultToItems,
  assetsResultToItems,
  coversResultToItems,
  landingResultToItems,
  namingResultToItems,
  normalizeTitle,
  mergeAiItems
} from './resultConverters';

describe('marketResultToItems', () => {
  it('devuelve UN solo item con todo el reporte (no divide)', () => {
    const content = '### 🕵️‍♂️ REPORTE\n\n#### 🧠 Demanda\nCosas\n\n#### 👤 Buyer\nGente';
    const items = marketResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
    expect(items[0].aiContent).toContain('REPORTE');
    expect(items[0].aiContent).toContain('Demanda');
    expect(items[0].aiContent).toContain('Buyer');
  });

  it('devuelve array vacío para contenido vacío', () => {
    expect(marketResultToItems('')).toEqual([]);
    expect(marketResultToItems('   \n  ')).toEqual([]);
  });
});

describe('assetsResultToItems', () => {
  it('divide por ángulos (### 🎬) y extrae Scene/Sample Context/Guion', () => {
    const content = `### 🎬 BENEFICIO ESPECÍFICO
## Scene
Producto en mano, fondo blanco, cámara lenta, 10 segundos.

## Sample Context
Premium comercial. Tono pulido, persuasivo. Dynamic pacing.

## Guión
[intrigue] ¿Cansado de productos que no funcionan?
[desire] Imaginate tener resultados visibles en días.
[confident] Probálo hoy sin riesgo.

### 🎬 TESTIMONIO
## Scene
Cliente feliz mostrando resultado, fondo hogareño.

## Sample Context
Tono cálido, testimonial genuino. Medium pacing.

## Guión
[emotion] Yo también lo probé y funcionó.
[information] Resultados visibles desde la primera semana.
[inspiration] Nunca volví a comprar otra marca.

### 🎵 Música
Electrónica alegre, 120bpm, entra desde segundo 0.`;

    const items = assetsResultToItems(content);
    expect(items).toHaveLength(2);
    expect(items[0].description).toContain('BENEFICIO ESPECÍFICO');

    // First item fields
    expect(items[0].scene).toContain('Producto en mano');
    expect(items[0].sampleContext).toContain('Premium');
    expect(items[0].script).toContain('intrigue');

    // Second item fields
    expect(items[1].description).toContain('TESTIMONIO');
    expect(items[1].scene).toContain('Cliente feliz');
    expect(items[1].sampleContext).toContain('cálido');
    expect(items[1].script).toContain('emotion');

    // Stage-level music stored on first item
    expect(items[0].music).toContain('Electrónica alegre');

    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('fallback a 1 item si no hay ángulos válidos', () => {
    const content = 'Solo texto sin estructura.';
    const items = assetsResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
  });
});

describe('coversResultToItems', () => {
  it('devuelve UN solo item (no divide)', () => {
    const content = '## Diseño A\nDescripción del diseño.\n\n## Diseño B\nOtra descripción.';
    const items = coversResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
    expect(items[0].aiContent).toContain('Diseño A');
    expect(items[0].aiContent).toContain('Diseño B');
  });
});

describe('landingResultToItems', () => {
  it('divide por secciones con headers markdown', () => {
    const content = '### 🎯 1. ABOVE THE FOLD\nTitular: algo\n\n### 💥 2. AGITACIÓN\nBullets.';
    const items = landingResultToItems(content);

    expect(items).toHaveLength(2);
    expect(items[0].description).toContain('ABOVE THE FOLD');
    expect(items[1].description).toContain('AGITACIÓN');
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('fallback a 1 item si no hay suficientes secciones', () => {
    const content = 'Solo texto plano.';
    const items = landingResultToItems(content);
    expect(items).toHaveLength(1);
  });
});

describe('namingResultToItems', () => {
  it('extrae hasta 5 opciones numeradas con nombre y promesa', () => {
    const content = `1. LaserTrack Pro™ - Cose recto sin esfuerzo en cualquier máquina
2. SewGuide™ - Líneas perfectas desde la primera costura
3. StitchLaser™ - Olvidate de las costuras torcidas para siempre
4. ProAlign™ - Guía tu costura con precisión de experto
6. Extra option that should be kept
7. This one should be ignored`;

    const items = namingResultToItems(content);

    expect(items).toHaveLength(5);
    expect(items[0].description).toBe('LaserTrack Pro™ - Cose recto sin esfuerzo en cualquier máquina');
    expect(items[1].description).toBe('SewGuide™ - Líneas perfectas desde la primera costura');
    expect(items[2].description).toBe('StitchLaser™ - Olvidate de las costuras torcidas para siempre');
    expect(items[3].description).toBe('ProAlign™ - Guía tu costura con precisión de experto');
    expect(items[4].description).toBe('Extra option that should be kept');
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('ignora líneas sin numeración y devuelve fallback con el contenido crudo', () => {
    const content = 'Texto libre sin numerar.\nOtra línea.';
    const items = namingResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Texto libre sin numerar.');
    expect(items[0].source).toBe('ai');
  });

  it('acepta espacios antes del número y líneas vacías', () => {
    const content = '\n  1. NameOne™ - Promesa uno\n\n  2. NameTwo™ - Promesa dos\n';
    const items = namingResultToItems(content);

    expect(items).toHaveLength(2);
    expect(items[0].description).toBe('NameOne™ - Promesa uno');
    expect(items[1].description).toBe('NameTwo™ - Promesa dos');
  });
});

describe('normalizeTitle', () => {
  it('removes accents, case and non-alphanumeric noise', () => {
    expect(normalizeTitle('Ángulo de Beneficio Específico')).toBe('angulodebeneficioespecifico');
    expect(normalizeTitle('### 🎬 Ángulo de Beneficio Específico')).toBe('angulodebeneficioespecifico');
    expect(normalizeTitle('  PROMESA   PREMIUM  ')).toBe('promesapremium');
  });
});

function makeExisting(id: string, description: string, overrides: Partial<import('@/types').LaunchStageItem> = {}) {
  return {
    id,
    description,
    completed: false,
    source: 'manual' as const,
    ...overrides
  };
}

describe('mergeAiItems', () => {
  it('matches generated items by normalized title and preserves existing description', () => {
    const existing = [
      makeExisting('a1', 'Ángulo de Beneficio Específico'),
      makeExisting('a2', 'Ángulo Emocional')
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Producto en mano.

## Sample Context
Tono premium.

## Guión
[intrigue] ¿Cansado?

### 🎬 Ángulo Emocional
## Scene
Cliente feliz.

## Sample Context
Tono cálido.

## Guión
[emotion] Funcionó.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets' });

    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('a1');
    expect(merged[0].description).toBe('Ángulo de Beneficio Específico');
    expect(merged[0].aiContent).toContain('Producto en mano');
    expect(merged[0].scene).toContain('Producto en mano');
    expect(merged[1].id).toBe('a2');
    expect(merged[1].description).toBe('Ángulo Emocional');
  });

  it('updates matched items on repeated generation without adding new items', () => {
    const existing = [
      makeExisting('a1', 'Ángulo de Beneficio Específico', { aiContent: 'old', scene: 'old scene' })
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Nueva escena.

## Sample Context
Nuevo tono.

## Guión
[confident] Comprá hoy.`);

    const first = mergeAiItems(existing, generated, { stage: 'assets' });
    const second = mergeAiItems(first, generated, { stage: 'assets' });

    expect(second).toHaveLength(1);
    expect(second[0].id).toBe('a1');
    expect(second[0].scene).toContain('Nueva escena');
  });

  it('preserves a manually renamed title when targetItemId fallback is used', () => {
    const existing = [
      makeExisting('a1', 'Promesa premium', { cost: 1200, notes: 'nota' }),
      makeExisting('a2', 'Ángulo Emocional')
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Escena de promesa.

## Sample Context
Tono exclusivo.

## Guión
[desire] Imaginate.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets', targetItemId: 'a1' });

    expect(merged).toHaveLength(2);
    const updated = merged.find(i => i.id === 'a1')!;
    expect(updated.description).toBe('Promesa premium');
    expect(updated.cost).toBe(1200);
    expect(updated.notes).toBe('nota');
    expect(updated.scene).toContain('Escena de promesa');
  });

  it('updates the single mercado item by position without changing description', () => {
    const existing = [makeExisting('m1', 'Estudio de Mercado')];
    const generated = marketResultToItems('### Reporte de mercado\n\nLa demanda es alta.');

    const merged = mergeAiItems(existing, generated, { stage: 'mercado' });

    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe('m1');
    expect(merged[0].description).toBe('Estudio de Mercado');
    expect(merged[0].aiContent).toContain('Reporte de mercado');
  });

  it('appends unmatched generated items as source: ai', () => {
    const existing = [makeExisting('a1', 'Ángulo de Beneficio Específico')];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Escena.

## Sample Context
Tono.

## Guión
[confident] CTA.

### 🎬 Ángulo Extra
## Scene
Otra escena.

## Sample Context
Otro tono.

## Guión
[information] Info.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets' });

    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('a1');
    const extra = merged.find(i => i.description.includes('Ángulo Extra'));
    expect(extra).toBeDefined();
    expect(extra!.source).toBe('ai');
  });

  it('preserves completed, cost, notes and imageUrl on matched items', () => {
    const existing = [
      makeExisting('a1', 'Ángulo de Beneficio Específico', {
        completed: true,
        cost: 50000,
        notes: 'revisar',
        imageUrl: 'http://example.com/img.png'
      })
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Escena.

## Sample Context
Tono.

## Guión
[confident] CTA.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets' });

    expect(merged[0].completed).toBe(true);
    expect(merged[0].cost).toBe(50000);
    expect(merged[0].notes).toBe('revisar');
    expect(merged[0].imageUrl).toBe('http://example.com/img.png');
  });
});

describe('assetsResultToItems single angle', () => {
  it('parses a one-angle response into scene, sampleContext and script', () => {
    const content = `### 🎬 Ángulo de Beneficio Específico
## Scene
Producto en mano, fondo blanco.

## Sample Context
Premium comercial.

## Guión
[intrigue] ¿Cansado?`;

    const items = assetsResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].description).toContain('Ángulo de Beneficio Específico');
    expect(items[0].scene).toContain('Producto en mano');
    expect(items[0].sampleContext).toContain('Premium comercial');
    expect(items[0].script).toContain('[intrigue]');
  });
});
