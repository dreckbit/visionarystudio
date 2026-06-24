import { Analysis } from '@/types';

export interface FileImporter {
  import(file: File): Promise<Partial<Analysis>[]>;
}
