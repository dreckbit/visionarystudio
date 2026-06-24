import { Analysis } from '@/types';

export interface AnalysisRepository {
  save(data: Partial<Analysis>): Promise<number>;
  getById(id: number): Promise<Analysis | null>;
  delete(id: number): Promise<boolean>;
}
