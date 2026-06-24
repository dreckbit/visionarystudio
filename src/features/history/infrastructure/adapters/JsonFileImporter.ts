import { Analysis } from '@/types';
import { FileImporter } from '../../domain/ports/FileImporter';

export class JsonFileImporter implements FileImporter {
  async import(file: File): Promise<Partial<Analysis>[]> {
    const text = await file.text();
    let parsed: unknown;

    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('El archivo no contiene JSON válido');
    }

    const listToImport = Array.isArray(parsed) ? parsed : [parsed];

    if (!listToImport.every(isValidImportRecord)) {
      throw new Error('Cada registro importado debe tener un nombre de producto');
    }

    return listToImport.map((raw) => {
      const record = { ...(raw as Record<string, unknown>) };
      delete record.id;
      return record as Partial<Analysis>;
    });
  }
}

function isValidImportRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'productName' in value &&
    typeof (value as Record<string, unknown>).productName === 'string' &&
    (value as Record<string, unknown>).productName !== ''
  );
}
