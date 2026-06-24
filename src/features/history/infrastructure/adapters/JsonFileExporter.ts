import { Analysis } from '@/types';
import { FileExporter } from '../../domain/ports/FileExporter';

export class JsonFileExporter implements FileExporter {
  exportAll(products: Analysis[]): void {
    const blob = new Blob([JSON.stringify(products, null, 2)], {
      type: 'application/json',
    });
    this.download(blob, `analisis-todos-${new Date().toISOString().split('T')[0]}.json`);
  }

  exportSingle(item: Analysis): void {
    const blob = new Blob([JSON.stringify(item, null, 2)], {
      type: 'application/json',
    });
    const safeName = item.productName
      .slice(0, 20)
      .replace(/[^a-zA-Z0-9]/g, '_');
    this.download(blob, `analisis-${safeName}.json`);
  }

  private download(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
