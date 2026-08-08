import { Analysis } from '@/types';

export interface AnalysisDraft {
  formState: Partial<Analysis>;
  suppliersInput: string;
  updatedAt: string;
}

export interface AnalysisDraftStore {
  load(key: string): Promise<AnalysisDraft | null>;
  save(key: string, draft: AnalysisDraft): Promise<void>;
  clear(key: string): Promise<void>;
}
