import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useHistory, UseHistoryOptions } from './useHistory';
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

function createOptions(overrides: Partial<UseHistoryOptions> = {}): UseHistoryOptions {
  return {
    products: [baseProduct],
    repository: {
      save: vi.fn().mockResolvedValue(1),
      getAll: vi.fn().mockResolvedValue([baseProduct]),
      delete: vi.fn().mockResolvedValue(true),
      clearAll: vi.fn().mockResolvedValue(undefined),
    },
    fileExporter: {
      exportAll: vi.fn(),
      exportSingle: vi.fn(),
    },
    fileImporter: {
      import: vi.fn().mockResolvedValue([]),
    },
    confirmationDialog: {
      confirm: vi.fn(),
    },
    aiPromptGenerator: {
      generate: vi.fn().mockResolvedValue('# Prompt maestro'),
    },
    productDataFormatter: {
      format: vi.fn().mockReturnValue('# Datos del producto'),
    },
    toastNotifier: {
      success: vi.fn(),
      error: vi.fn(),
    },
    navigator: {
      edit: vi.fn(),
      launch: vi.fn(),
    },
    onDataChange: vi.fn(),
    ...overrides,
  };
}

describe('useHistory', () => {
  it('copies formatted product data to clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(globalThis.navigator, { clipboard: { writeText } });

    const options = createOptions();
    const { result } = renderHook(() => useHistory(options));

    await act(async () => {
      await result.current.handleCopyProductData(baseProduct);
    });

    expect(options.productDataFormatter.format).toHaveBeenCalledWith(baseProduct);
    expect(writeText).toHaveBeenCalledWith('# Datos del producto');
    expect(options.toastNotifier.success).toHaveBeenCalledWith('Datos del producto copiados al portapapeles');
    expect(result.current.isCopyingProductData).toBe(false);
  });

  it('shows error toast when copying product data fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard denied'));
    Object.assign(globalThis.navigator, { clipboard: { writeText } });

    const options = createOptions();
    const { result } = renderHook(() => useHistory(options));

    await act(async () => {
      await result.current.handleCopyProductData(baseProduct);
    });

    expect(options.toastNotifier.error).toHaveBeenCalledWith('Clipboard denied');
    expect(result.current.isCopyingProductData).toBe(false);
  });
});
