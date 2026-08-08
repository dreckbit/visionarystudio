import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useAnalysisForm, UseAnalysisFormOptions } from './useAnalysisForm';
import { Analysis, CalcResults } from '@/types';
import { ScoreResult } from '@/utils/scoring';
import { AnalysisRepository } from '../../domain/ports/AnalysisRepository';
import { PriceCalculator } from '../../domain/ports/PriceCalculator';
import { ProductScorer } from '../../domain/ports/ProductScorer';
import { ToastNotifier } from '../../domain/ports/ToastNotifier';
import { ConfigProvider } from '../../domain/ports/ConfigProvider';
import { AnalysisDraft, AnalysisDraftStore } from '../../domain/ports/AnalysisDraftStore';
import { IndexedDbDraftStore } from '../../infrastructure/adapters/IndexedDbDraftStore';

vi.mock('@/db', () => ({
  saveConfig: vi.fn().mockResolvedValue(true),
  getConfig: vi.fn().mockResolvedValue(null),
  deleteConfig: vi.fn().mockResolvedValue(true),
}));

import { getConfig } from '@/db';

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

function createMockDraftStore() {
  return {
    load: vi.fn().mockResolvedValue(null),
    save: vi.fn().mockResolvedValue(undefined),
    clear: vi.fn().mockResolvedValue(undefined),
  };
}

function createMockPriceCalculator(): PriceCalculator {
  return {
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
}

function createMockProductScorer(): ProductScorer {
  return {
    evaluate: vi.fn().mockReturnValue(createScoreResult(5)),
    getSuppliersArray: vi.fn((input: string) =>
      input ? input.split(',').map(s => s.trim()).filter(Boolean) : []
    ),
    getSuppliersCount: vi.fn((input: string) =>
      input ? input.split(',').map(s => s.trim()).filter(Boolean).length : 0
    ),
  };
}

function createMockToastNotifier(): ToastNotifier {
  return {
    success: vi.fn(),
    error: vi.fn(),
  };
}

function createMockConfigProvider(): ConfigProvider {
  return {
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
}

function createMockRepository(): AnalysisRepository {
  return {
    save: vi.fn().mockResolvedValue(1),
    getById: vi.fn().mockResolvedValue(null),
    delete: vi.fn().mockResolvedValue(true),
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
      draftStore: createMockDraftStore(),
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

  describe('draft persistence', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    function buildOptions(overrides: Partial<UseAnalysisFormOptions> = {}) {
      const draftStore = createMockDraftStore();
      const repository = createMockRepository();
      const options: UseAnalysisFormOptions = {
        editingId: null,
        repository,
        priceCalculator: createMockPriceCalculator(),
        productScorer: createMockProductScorer(),
        toastNotifier: createMockToastNotifier(),
        configProvider: createMockConfigProvider(),
        draftStore,
        ...overrides,
      };
      return { options, draftStore, repository };
    }

    it('hydrates a stored draft on mount in new-analysis mode', async () => {
      const { options, draftStore } = buildOptions();
      draftStore.load.mockResolvedValue({
        formState: { productName: 'Draft Product' },
        suppliersInput: 'sup1, sup2',
        updatedAt: '2024-01-01T00:00:00.000Z',
      } satisfies AnalysisDraft);

      const { result } = renderHook(() => useAnalysisForm(options));

      await waitFor(() => {
        expect(result.current.formState.productName).toBe('Draft Product');
      });
      expect(result.current.suppliersInput).toBe('sup1, sup2');
      expect(draftStore.load).toHaveBeenCalledWith('new');
    });

    it('does not overwrite a stored draft with the initial empty state before hydration', async () => {
      vi.useFakeTimers();
      const { options, draftStore } = buildOptions();
      let resolveLoad!: (draft: AnalysisDraft | null) => void;
      draftStore.load.mockImplementation(
        () => new Promise<AnalysisDraft | null>(resolve => { resolveLoad = resolve; })
      );

      renderHook(() => useAnalysisForm(options));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      expect(draftStore.save).not.toHaveBeenCalled();

      await act(async () => {
        resolveLoad({
          formState: { productName: 'Late Draft' },
          suppliersInput: '',
          updatedAt: '2024-01-01T00:00:00.000Z',
        });
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    it('autosaves after changes once the debounce elapses', async () => {
      vi.useFakeTimers();
      const { options, draftStore } = buildOptions();

      const { result } = renderHook(() => useAnalysisForm(options));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      act(() => {
        result.current.setField('productName', 'Autosaved Product');
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(600);
      });

      expect(draftStore.save).toHaveBeenCalledWith('new', expect.objectContaining({
        formState: expect.objectContaining({ productName: 'Autosaved Product' }),
        suppliersInput: '',
        updatedAt: expect.any(String),
      }));
    });

    it('resetForm clears the draft', async () => {
      const { options, draftStore } = buildOptions();
      draftStore.load.mockResolvedValue({
        formState: { productName: 'Draft Product' },
        suppliersInput: 'sup1',
        updatedAt: '2024-01-01T00:00:00.000Z',
      } satisfies AnalysisDraft);

      const { result } = renderHook(() => useAnalysisForm(options));
      await waitFor(() => {
        expect(result.current.formState.productName).toBe('Draft Product');
      });

      act(() => {
        result.current.resetForm();
      });

      expect(draftStore.clear).toHaveBeenCalledWith('new');
      expect(result.current.formState.productName).toBe('');
      expect(result.current.suppliersInput).toBe('');
    });

    it('successful saveProduct clears the draft', async () => {
      const { options, draftStore } = buildOptions();
      const onSaved = vi.fn();
      options.onSaved = onSaved;
      const { id: _id, ...validFormState } = createMockAnalysis(5);
      draftStore.load.mockResolvedValue({
        formState: validFormState,
        suppliersInput: 'supplier1',
        updatedAt: '2024-01-01T00:00:00.000Z',
      } satisfies AnalysisDraft);

      const { result } = renderHook(() => useAnalysisForm(options));
      await waitFor(() => {
        expect(result.current.formState.productName).toBe('Test Product');
      });

      await act(async () => {
        await result.current.saveProduct();
      });

      expect(draftStore.clear).toHaveBeenCalledWith('new');
      expect(onSaved).toHaveBeenCalled();
    });

    it('edit mode uses key edit:<id> and applies the draft over repository data', async () => {
      const analysis = createMockAnalysis(5);
      const { options, draftStore, repository } = buildOptions({ editingId: 42 });
      (repository.getById as ReturnType<typeof vi.fn>).mockResolvedValue(analysis);
      draftStore.load.mockResolvedValue({
        formState: { ...analysis, productName: 'Unsaved Rename' },
        suppliersInput: 'draft-supplier',
        updatedAt: '2024-01-01T00:00:00.000Z',
      } satisfies AnalysisDraft);

      const { result } = renderHook(() => useAnalysisForm(options));

      await waitFor(() => {
        expect(result.current.formState.productName).toBe('Unsaved Rename');
      });
      expect(draftStore.load).toHaveBeenCalledWith('edit:42');
      expect(repository.getById).toHaveBeenCalledWith(42);
      expect(result.current.formState.store).toBe('Store');
      expect(result.current.suppliersInput).toBe('draft-supplier');
    });
  });
});

describe('IndexedDbDraftStore', () => {
  afterEach(() => {
    vi.mocked(getConfig).mockReset().mockResolvedValue(null);
    delete (globalThis as Record<string, unknown>).indexedDB;
  });

  beforeEach(() => {
    (globalThis as Record<string, unknown>).indexedDB = {};
  });

  it('ignores corrupt draft JSON gracefully', async () => {
    vi.mocked(getConfig).mockResolvedValue(['{not valid json']);
    const store = new IndexedDbDraftStore();
    await expect(store.load('new')).resolves.toBeNull();
  });

  it('ignores drafts with an invalid shape', async () => {
    vi.mocked(getConfig).mockResolvedValue([JSON.stringify({ formState: 'nope', suppliersInput: 5 })]);
    const store = new IndexedDbDraftStore();
    await expect(store.load('new')).resolves.toBeNull();
  });

  it('loads a valid draft', async () => {
    const draft: AnalysisDraft = {
      formState: { productName: 'Stored' },
      suppliersInput: 'a, b',
      updatedAt: '2024-01-01T00:00:00.000Z',
    };
    vi.mocked(getConfig).mockResolvedValue([JSON.stringify(draft)]);
    const store = new IndexedDbDraftStore();
    await expect(store.load('new')).resolves.toEqual(draft);
    expect(getConfig).toHaveBeenCalledWith('draft:new');
  });
});
