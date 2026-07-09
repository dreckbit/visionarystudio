import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useAnalysisForm, UseAnalysisFormOptions } from './useAnalysisForm';
import { Analysis, CalcResults } from '@/types';
import { ScoreResult } from '@/utils/scoring';
import { AnalysisRepository } from '../../domain/ports/AnalysisRepository';
import { PriceCalculator } from '../../domain/ports/PriceCalculator';
import { ProductScorer } from '../../domain/ports/ProductScorer';
import { ToastNotifier } from '../../domain/ports/ToastNotifier';
import { ConfigProvider } from '../../domain/ports/ConfigProvider';

function createScoreResult(scoreFinal: number): ScoreResult {
  return {
    scoreBase: scoreFinal,
    scoreFinal,
    pricePenalty: 0,
    category: 'Test',
    result: `Puntuación: ${scoreFinal}`,
    extraMessage: '',
    marketMessage: '',
    breakdownItems: [],
  };
}

function createMockAnalysis(score: number): Analysis {
  return {
    id: 42,
    productName: 'Test Product',
    date: '2024-01-01',
    platform: 'Dropi',
    productLink: 'https://example.com',
    keywords: 'test',
    photo: '',
    supplierPrice: 100,
    suppliers: ['supplier1'],
    suggestedPrice: 150,
    sellPrice: 200,
    competitorCount: 'Menos de 2',
    competitorPrice: 180,
    catalogAvailable: 'Si',
    canImport: 'Si',
    aov: 'Bajo',
    satisfiesNeed: 'Si',
    needFulfilled: 'yes',
    wowEffect: 'Si',
    captivatingAd: 'No',
    highValuePerception: 'Si',
    isBlackProduct: 'No',
    store: 'Store',
    videoLink: 'https://video.com',
    sellingAngle: 'Angle',
    campaignName: 'Campaign',
    testAction: 'Action',
    collection: 'Collection',
    campaignStatus: 'APAGADO',
    developer: 'Dev',
    notes: '',
    score,
    result: 'Original',
    category: 'Test',
    marketplaceMessage: '',
  };
}

describe('useAnalysisForm', () => {
  it('recalculates the score when editing an existing product and saving', async () => {
    const originalScore = 5;
    const updatedScore = 7;

    const saveMock = vi.fn().mockResolvedValue(42);
    const repository: AnalysisRepository = {
      save: saveMock,
      getById: vi.fn().mockResolvedValue(createMockAnalysis(originalScore)),
      delete: vi.fn().mockResolvedValue(true),
    };

    const productScorer: ProductScorer = {
      evaluate: vi.fn((formState, _suppliersInput) => {
        if (formState.competitorCount === 'Mas de 3') {
          return createScoreResult(updatedScore);
        }
        return createScoreResult(originalScore);
      }),
      getSuppliersArray: vi.fn((input: string) =>
        input ? input.split(',').map(s => s.trim()).filter(Boolean) : []
      ),
      getSuppliersCount: vi.fn((input: string) =>
        input ? input.split(',').map(s => s.trim()).filter(Boolean).length : 0
      ),
    };

    const priceCalculator: PriceCalculator = {
      calculate: vi.fn().mockReturnValue({
        baseFreight: 0,
        returnFreight: 0,
        cpaParam: 0,
        cpa2: 0,
        cpaCosted: 0,
        taxes: 0,
        totalCosts: 0,
        profit: 0,
        suggestedPrice: 0,
        actualProfit: 0,
        actualProfitPct: 0,
        breakEvenCpa: 0,
        twoUnitOffer: { sellingPrice: 0, profit: 0 },
        threeUnitOffer: { sellingPrice: 0, profit: 0 },
      } as CalcResults),
      getDefaultConstants: vi.fn().mockReturnValue({ baseFreight: 0, cpa2: 0 }),
    };

    const toastNotifier: ToastNotifier = {
      success: vi.fn(),
      error: vi.fn(),
    };

    const configProvider: ConfigProvider = {
      getDevelopers: vi.fn().mockReturnValue([]),
      getStores: vi.fn().mockReturnValue([]),
      getCollections: vi.fn().mockReturnValue([]),
      getActions: vi.fn().mockReturnValue([]),
      getPlatforms: vi.fn().mockReturnValue(['Dropi']),
      getOfferTypes: vi.fn().mockReturnValue([]),
      getFreightCosts: vi.fn().mockReturnValue([]),
      getDestinationCountries: vi.fn().mockReturnValue([]),
      getAdminCosts: vi.fn().mockReturnValue([]),
      getFulfillmentCosts: vi.fn().mockReturnValue([]),
    };

    const options: UseAnalysisFormOptions = {
      editingId: 42,
      repository,
      priceCalculator,
      productScorer,
      toastNotifier,
      configProvider,
    };

    const { result } = renderHook(() => useAnalysisForm(options));

    await waitFor(() => {
      expect(result.current.formState.productName).toBe('Test Product');
    });

    act(() => {
      result.current.setField('competitorCount', 'Mas de 3');
    });

    await act(async () => {
      await result.current.saveProduct();
    });

    expect(saveMock).toHaveBeenCalledTimes(1);
    const saved = saveMock.mock.calls[0][0];
    expect(saved.score).toBe(updatedScore);
    expect(saved.result).toBe(`Puntuación: ${updatedScore}`);
    expect(saved.category).toBe('Test');
  });
});
