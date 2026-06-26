import { describe, it, expect } from 'vitest';
import {
  marketResultToItems,
  assetsResultToItems,
  coversResultToItems,
  landingResultToItems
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
