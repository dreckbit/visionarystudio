import { describe, it, expect } from 'vitest';
import { filterProducts } from './filterProducts';
import { Analysis } from '@/types';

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

describe('filterProducts', () => {
  it('filters by case-insensitive search term', () => {
    const products: Analysis[] = [
      { ...baseProduct, id: 1, productName: 'LáserTrack' },
      { ...baseProduct, id: 2, productName: 'Auriculares Pro' },
    ];

    const result = filterProducts(products, {
      searchTerm: 'auriculares',
      collection: '',
      verdict: '',
    });

    expect(result).toHaveLength(1);
    expect(result[0].productName).toBe('Auriculares Pro');
  });

  it('filters by collection', () => {
    const products: Analysis[] = [
      { ...baseProduct, id: 1, collection: 'Tecnología' },
      { ...baseProduct, id: 2, collection: 'Hogar' },
    ];

    const result = filterProducts(products, {
      searchTerm: '',
      collection: 'Hogar',
      verdict: '',
    });

    expect(result).toHaveLength(1);
    expect(result[0].collection).toBe('Hogar');
  });

  it('filters by verdict category', () => {
    const products: Analysis[] = [
      { ...baseProduct, id: 1, category: 'Testeo fijo' },
      { ...baseProduct, id: 2, category: 'No se debería testear' },
    ];

    const result = filterProducts(products, {
      searchTerm: '',
      collection: '',
      verdict: 'No se debería testear',
    });

    expect(result).toHaveLength(1);
    expect(result[0].category).toBe('No se debería testear');
  });

  it('sorts products newest first by createdAt', () => {
    const products: Analysis[] = [
      { ...baseProduct, id: 1, createdAt: '2024-01-10T10:00:00.000Z' },
      { ...baseProduct, id: 2, createdAt: '2024-01-20T10:00:00.000Z' },
      { ...baseProduct, id: 3, createdAt: '2024-01-15T10:00:00.000Z' },
    ];

    const result = filterProducts(products, {
      searchTerm: '',
      collection: '',
      verdict: '',
    });

    expect(result.map((p) => p.id)).toEqual([2, 3, 1]);
  });

  it('returns all products when no filters are set', () => {
    const products: Analysis[] = [
      { ...baseProduct, id: 1 },
      { ...baseProduct, id: 2 },
    ];

    const result = filterProducts(products, {
      searchTerm: '',
      collection: '',
      verdict: '',
    });

    expect(result).toHaveLength(2);
  });
});
