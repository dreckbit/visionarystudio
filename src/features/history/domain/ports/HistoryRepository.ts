import { Analysis } from '@/types';

export interface HistoryRepository {
  getAll(): Promise<Analysis[]>;
  save(data: Partial<Analysis>): Promise<number>;
  delete(id: number): Promise<boolean>;
  clearAll(): Promise<boolean>;
}
