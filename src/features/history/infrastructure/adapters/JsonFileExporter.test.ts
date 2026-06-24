import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { JsonFileExporter } from './JsonFileExporter';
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

describe('JsonFileExporter', () => {
  const mockAnchor = {
    href: '',
    download: '',
    click: vi.fn(),
  };
  const mockUrl = {
    createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
    revokeObjectURL: vi.fn(),
  };

  beforeEach(() => {
    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(mockAnchor),
    });
    vi.stubGlobal('URL', mockUrl);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('exports all products with dated filename', () => {
    const exporter = new JsonFileExporter();
    const products = [
      { ...baseProduct },
      { ...baseProduct, id: 2, productName: 'Auriculares' },
    ];

    exporter.exportAll(products);

    expect(mockUrl.createObjectURL).toHaveBeenCalledTimes(1);
    expect(mockAnchor.href).toBe('blob:mock-url');
    expect(mockAnchor.download).toMatch(/analisis-todos-\d{4}-\d{2}-\d{2}\.json/);
    expect(mockAnchor.click).toHaveBeenCalledTimes(1);
    expect(mockUrl.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('exports a single product with sanitized filename', () => {
    const exporter = new JsonFileExporter();
    const product = { ...baseProduct, productName: 'Láser Track Pro!' };

    exporter.exportSingle(product);

    expect(mockAnchor.download).toBe('analisis-L_ser_Track_Pro_.json');
    expect(mockAnchor.click).toHaveBeenCalledTimes(1);
  });
});
