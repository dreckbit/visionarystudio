import { describe, it, expect } from 'vitest';
import {
  splitAiContent,
  marketResultToItems,
  videosResultToItems,
  coversResultToItems,
  landingResultToItems
} from './resultConverters';

describe('splitAiContent', () => {
  it('divide por headers markdown', () => {
    const content = '## Hook inicial\nMuestra el problema en 3 segundos.\n\n## Cuerpo\nExplica la solución.';
    const items = splitAiContent(content);

    expect(items).toHaveLength(2);
    expect(items[0].description).toContain('Hook inicial');
    expect(items[1].description).toContain('Cuerpo');
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('divide por bullets si no hay headers', () => {
    const content = 'Intro sin items\n- Primer ítem\n- Segundo ítem con más texto\n- Tercer ítem';
    const items = splitAiContent(content);

    expect(items.length).toBeGreaterThanOrEqual(2);
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('fallback a ítem único', () => {
    const content = 'Solo un párrafo de texto sin bullets ni headers.';
    const items = splitAiContent(content);

    expect(items).toHaveLength(1);
    expect(items[0].aiContent).toBe(content);
    expect(items[0].source).toBe('ai');
  });

  it('devuelve array vacío para contenido vacío', () => {
    expect(splitAiContent('')).toEqual([]);
    expect(splitAiContent('   \n  ')).toEqual([]);
  });
});

describe('conversores de etapa', () => {
  const content = '## Idea 1\nContenido A\n\n## Idea 2\nContenido B';

  it.each([
    { fn: marketResultToItems, name: 'marketResultToItems' },
    { fn: videosResultToItems, name: 'videosResultToItems' },
    { fn: coversResultToItems, name: 'coversResultToItems' },
    { fn: landingResultToItems, name: 'landingResultToItems' }
  ])('$name devuelve ítems con source: "ai"', ({ fn }) => {
    const items = fn(content);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });
});
