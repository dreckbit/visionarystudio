import { Analysis } from '@/types';

export interface FileExporter {
  exportAll(products: Analysis[]): void;
  exportSingle(item: Analysis): void;
}
