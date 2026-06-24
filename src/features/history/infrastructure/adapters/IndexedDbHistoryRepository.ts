import { Analysis } from '@/types';
import { getAll, saveAnalysis, deleteAnalysis, clearAll } from '@/db';
import { HistoryRepository } from '../../domain/ports/HistoryRepository';

export class IndexedDbHistoryRepository implements HistoryRepository {
  async getAll(): Promise<Analysis[]> {
    return getAll();
  }

  async save(data: Partial<Analysis>): Promise<number> {
    return saveAnalysis(data);
  }

  async delete(id: number): Promise<boolean> {
    return deleteAnalysis(id);
  }

  async clearAll(): Promise<boolean> {
    return clearAll();
  }
}
