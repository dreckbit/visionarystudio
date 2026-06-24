import { Analysis } from '@/types';
import { saveAnalysis, getById, deleteAnalysis } from '@/db';
import { AnalysisRepository } from '../../domain/ports/AnalysisRepository';

export class IndexedDbAnalysisRepository implements AnalysisRepository {
  async save(data: Partial<Analysis>): Promise<number> {
    return saveAnalysis(data);
  }

  async getById(id: number): Promise<Analysis | null> {
    return getById(id);
  }

  async delete(id: number): Promise<boolean> {
    return deleteAnalysis(id);
  }
}
