import { describe, it, expect } from 'vitest';
import { JsonFileImporter } from './JsonFileImporter';

function createJsonFile(content: unknown): File {
  const blob = new Blob([JSON.stringify(content)], { type: 'application/json' });
  return new File([blob], 'test.json', { type: 'application/json' });
}

describe('JsonFileImporter', () => {
  it('imports an array of valid records and strips ids', async () => {
    const importer = new JsonFileImporter();
    const file = createJsonFile([
      { id: 99, productName: 'LáserTrack', score: 85 },
      { id: 100, productName: 'Auriculares', score: 70 },
    ]);

    const result = await importer.import(file);

    expect(result).toHaveLength(2);
    expect(result[0]).not.toHaveProperty('id');
    expect(result[0].productName).toBe('LáserTrack');
    expect(result[1].productName).toBe('Auriculares');
  });

  it('imports a single object wrapped as array', async () => {
    const importer = new JsonFileImporter();
    const file = createJsonFile({ productName: 'Solo producto' });

    const result = await importer.import(file);

    expect(result).toHaveLength(1);
    expect(result[0].productName).toBe('Solo producto');
  });

  it('rejects invalid JSON', async () => {
    const importer = new JsonFileImporter();
    const blob = new Blob(['not-json'], { type: 'application/json' });
    const file = new File([blob], 'bad.json', { type: 'application/json' });

    await expect(importer.import(file)).rejects.toThrow(
      'El archivo no contiene JSON válido'
    );
  });

  it('rejects records without productName', async () => {
    const importer = new JsonFileImporter();
    const file = createJsonFile([{ productName: 'Valido' }, { score: 50 }]);

    await expect(importer.import(file)).rejects.toThrow(
      'Cada registro importado debe tener un nombre de producto'
    );
  });

  it('rejects empty productName strings', async () => {
    const importer = new JsonFileImporter();
    const file = createJsonFile([{ productName: '' }]);

    await expect(importer.import(file)).rejects.toThrow(
      'Cada registro importado debe tener un nombre de producto'
    );
  });
});
