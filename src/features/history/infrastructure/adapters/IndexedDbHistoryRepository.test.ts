import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IndexedDbHistoryRepository } from './IndexedDbHistoryRepository';
import { getAll, saveAnalysis, deleteAnalysis, clearAll } from '@/db';
import { Analysis } from '@/types';

vi.mock('@/db', () => ({
  getAll: vi.fn(),
  saveAnalysis: vi.fn(),
  deleteAnalysis: vi.fn(),
  clearAll: vi.fn(),
}));

const baseProduct: Analysis = {
  id: 1,
  productName: 'LáserTrack',
  date: '2024-01-15',
  platform: 'Dropi',
  productLink: '',
  keywords: '',
  photo: '',
  supplierPrice: 10000,
  suppliers: [],
  suggestedPrice: 15000,
  sellPrice: 129900,
  competitorCount: 'Menos de 2',
  competitorPrice: 0,
  catalogAvailable: 'Si',
  canImport: 'Si',
  aov: 'Bajo',
  satisfiesNeed: 'Si',
  needFulfilled: '',
  wowEffect: 'Si',
  captivatingAd: 'Si',
  highValuePerception: 'Si',
  isBlackProduct: 'No',
  store: 'Mi Tienda',
  videoLink: '',
  sellingAngle: '',
  campaignName: '',
  testAction: '',
  collection: 'Tecnología',
  campaignStatus: 'APAGADO',
  developer: '',
  notes: '',
  score: 85,
  result: '',
  category: 'Testeo fijo',
  marketplaceMessage: '',
  createdAt: '2024-01-15T10:00:00.000Z',
};

describe('IndexedDbHistoryRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('delegates getAll to db.getAll', async () => {
    const repository = new IndexedDbHistoryRepository();
    const products = [{ ...baseProduct }];
    (getAll as ReturnType<typeof vi.fn>).mockResolvedValue(products);

    const result = await repository.getAll();

    expect(getAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual(products);
  });

  it('delegates save to db.saveAnalysis and returns id', async () => {
    const repository = new IndexedDbHistoryRepository();
    const data = { productName: 'Nuevo' };
    (saveAnalysis as ReturnType<typeof vi.fn>).mockResolvedValue(42);

    const result = await repository.save(data);

    expect(saveAnalysis).toHaveBeenCalledWith(data);
    expect(result).toBe(42);
  });

  it('delegates delete to db.deleteAnalysis and returns boolean', async () => {
    const repository = new IndexedDbHistoryRepository();
    (deleteAnalysis as ReturnType<typeof vi.fn>).mockResolvedValue(true);

    const result = await repository.delete(1);

    expect(deleteAnalysis).toHaveBeenCalledWith(1);
    expect(result).toBe(true);
  });

  it('delegates clearAll to db.clearAll and returns boolean', async () => {
    const repository = new IndexedDbHistoryRepository();
    (clearAll as ReturnType<typeof vi.fn>).mockResolvedValue(true);

    const result = await repository.clearAll();

    expect(clearAll).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
  });
});
