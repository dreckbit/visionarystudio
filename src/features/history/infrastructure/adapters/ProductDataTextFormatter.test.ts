import { describe, it, expect, vi } from 'vitest';
import { ProductDataTextFormatter } from './ProductDataTextFormatter';
import { Analysis } from '@/types';

const mockBuildProductDataText = vi.fn();

vi.mock('@/utils/productDataBuilder', () => ({
  buildProductDataText: (...args: unknown[]) => mockBuildProductDataText(...args),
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

describe('ProductDataTextFormatter', () => {
  it('delegates to buildProductDataText and returns the formatted markdown', () => {
    const formatter = new ProductDataTextFormatter();
    const expectedText = '# Datos del producto\n\n- **Producto:** LáserTrack';
    mockBuildProductDataText.mockReturnValue(expectedText);

    const result = formatter.format(baseProduct);

    expect(mockBuildProductDataText).toHaveBeenCalledTimes(1);
    expect(mockBuildProductDataText).toHaveBeenCalledWith(baseProduct);
    expect(result).toBe(expectedText);
  });

  it('propagates errors from buildProductDataText', () => {
    const formatter = new ProductDataTextFormatter();
    const error = new Error('Builder failure');
    mockBuildProductDataText.mockImplementation(() => {
      throw error;
    });

    expect(() => formatter.format(baseProduct)).toThrow('Builder failure');
  });
});
