import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analysis, CalcParams, Country } from '@/types';
import { ScoreResult } from '@/utils/scoring';
import { CalcResults } from '@/types';
import { fileToBase64, validateImageFile } from '@/utils/image';
import { AnalysisRepository } from '../../domain/ports/AnalysisRepository';
import { PriceCalculator } from '../../domain/ports/PriceCalculator';
import { ProductScorer } from '../../domain/ports/ProductScorer';
import { ToastNotifier } from '../../domain/ports/ToastNotifier';
import { ConfigProvider } from '../../domain/ports/ConfigProvider';
import { AnalysisDraftStore } from '../../domain/ports/AnalysisDraftStore';
import { AnalysisFormValidator } from '../services/AnalysisFormValidator';
import { SuppliersParser } from '../services/SuppliersParser';
import { AnalysisConfig } from '../../domain/models/AnalysisConfig';

export interface UseAnalysisFormOptions {
  editingId: number | null;
  repository: AnalysisRepository;
  priceCalculator: PriceCalculator;
  productScorer: ProductScorer;
  toastNotifier: ToastNotifier;
  configProvider: ConfigProvider;
  draftStore: AnalysisDraftStore;
  calcParams?: CalcParams;
  onCalcParamsChange?: (params: CalcParams) => void;
  onSaved?: () => void;
  onReset?: () => void;
}

export interface UseAnalysisFormReturn {
  formState: Partial<Analysis>;
  suppliersInput: string;
  scoreResult: ScoreResult;
  calcParams: CalcParams;
  calcResult: CalcResults;
  config: AnalysisConfig;
  isEditing: boolean;
  isSubmitting: boolean;
  setField: <K extends keyof Analysis>(field: K, value: Analysis[K]) => void;
  setSuppliersInput: (value: string) => void;
  setCalcParam: <K extends keyof CalcParams>(field: K, value: CalcParams[K]) => void;
  handleCountryChange: (country: Country) => void;
  handleFileChange: (file: File) => Promise<void>;
  handleReferenceImagesChange: (files: FileList) => Promise<void>;
  removeReferenceImage: (index: number) => void;
  removePhoto: () => void;
  resetForm: () => void;
  saveProduct: () => Promise<void>;
}

function getInitialFormState(config: AnalysisConfig): Partial<Analysis> {
  return {
    productName: '',
    date: new Date().toISOString().split('T')[0],
    platform: config.platforms[0] || 'Dropi',
    productLink: '',
    keywords: '',
    photo: '',
    supplierPrice: 0,
    suggestedPrice: 0,
    sellPrice: 0,
    competitorPrice: 0,
    competitorCount: 'Menos de 2',
    catalogAvailable: 'Si',
    canImport: 'Si',
    aov: 'Bajo',
    satisfiesNeed: 'Si',
    needFulfilled: '',
    wowEffect: 'Si',
    captivatingAd: 'No',
    highValuePerception: 'Si',
    isBlackProduct: 'No',
    store: config.stores[0] || '',
    videoLink: '',
    sellingAngle: '',
    campaignName: '',
    testAction: config.actions[0] || '',
    collection: config.collections[0] || '',
    campaignStatus: 'APAGADO',
    developer: config.developers[0] || '',
    notes: '',
    devReferenceName: '',
    devDescription: '',
    devReviews: '',
    devGraphicResources: '',
    devVideoResources: '',
    offerType: '',
    offerDetails: '',
    referenceImages: [],
  };
}

function getInitialCalcParams(config: AnalysisConfig, initial?: CalcParams): CalcParams {
  const country = initial?.country || (typeof localStorage !== 'undefined' ? localStorage.getItem('selectedCountry') : null) || 'Colombia';
  return {
    country,
    supplierPrice: initial?.supplierPrice ?? 0,
    baseFreight: initial?.baseFreight ?? null,
    costAdm: initial?.costAdm ?? 0,
    fulfillmentCost: initial?.fulfillmentCost ?? 0,
    profitPct: initial?.profitPct ?? 15,
    effectivenessPct: initial?.effectivenessPct ?? 75,
    pctCPA: initial?.pctCPA ?? 20,
    cancellationPct: initial?.cancellationPct ?? 10,
    taxPct: initial?.taxPct ?? 0,
    cpa2: initial?.cpa2 ?? null,
  };
}

function getValueForCountry(country: string, list: string[]): number | null {
  const searchUpper = country.toUpperCase();
  const searchShort = country.substring(0, 2).toUpperCase();

  const foundStr = list.find(item => {
    const parts = item.split(' - ');
    if (parts.length < 2) return false;
    const key = parts[0].trim().toUpperCase();
    return key === searchUpper || key === searchShort;
  });

  if (foundStr) {
    const val = Number(foundStr.split(' - ')[1]);
    return isNaN(val) ? null : val;
  }
  return null;
}

export function useAnalysisForm(options: UseAnalysisFormOptions): UseAnalysisFormReturn {
  const {
    editingId,
    repository,
    priceCalculator,
    productScorer,
    toastNotifier,
    configProvider,
    draftStore,
    calcParams: externalCalcParams,
    onCalcParamsChange,
    onSaved,
    onReset,
  } = options;

  const isControlled = externalCalcParams !== undefined && onCalcParamsChange !== undefined;

  const config = useMemo<AnalysisConfig>(() => ({
    developers: configProvider.getDevelopers(),
    stores: configProvider.getStores(),
    collections: configProvider.getCollections(),
    actions: configProvider.getActions(),
    platforms: configProvider.getPlatforms(),
    offerTypes: configProvider.getOfferTypes(),
    freightCosts: configProvider.getFreightCosts(),
    destinationCountries: configProvider.getDestinationCountries(),
    adminCosts: configProvider.getAdminCosts(),
    fulfillmentCosts: configProvider.getFulfillmentCosts(),
  }), [configProvider]);

  const [formState, setFormState] = useState<Partial<Analysis>>(() => getInitialFormState(config));
  const [suppliersInput, setSuppliersInput] = useState<string>('');
  const [internalCalcParams, setInternalCalcParams] = useState<CalcParams>(() => getInitialCalcParams(config, externalCalcParams));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const draftKey = useMemo(() => (editingId ? `edit:${editingId}` : 'new'), [editingId]);
  const hydratedRef = useRef(false);

  const calcParams = isControlled ? externalCalcParams : internalCalcParams;

  const setCalcParams = useCallback((updater: (prev: CalcParams) => CalcParams) => {
    if (isControlled) {
      onCalcParamsChange(updater(calcParams));
    } else {
      setInternalCalcParams(updater);
    }
  }, [isControlled, calcParams, onCalcParamsChange]);

  const setCalcParamsRef = useRef(setCalcParams);
  setCalcParamsRef.current = setCalcParams;
  const externalCalcParamsRef = useRef(externalCalcParams);
  externalCalcParamsRef.current = externalCalcParams;

  const resetForm = useCallback(() => {
    setFormState(getInitialFormState(config));
    setSuppliersInput('');
    setCalcParamsRef.current(() => getInitialCalcParams(config, externalCalcParamsRef.current));
    draftStore.clear(draftKey).catch(() => {});
  }, [config, draftStore, draftKey]);

  // AnalysisFormContainer is keyed by editingId (App.tsx: key={editingId ?? 'new'}).
  // That guarantees a fresh mount when entering/exiting edit mode, preventing
  // stale form state or accidental resets from config changes (stores, platforms, etc.).
  // On mount, if editingId is set, load the saved data from the repository; then
  // apply any persisted draft (unsaved changes) on top of it. Draft autosave is
  // gated on hydratedRef so the initial empty state never overwrites a stored draft.
  useEffect(() => {
    let cancelled = false;

    const applyDraft = async () => {
      try {
        const draft = await draftStore.load(draftKey);
        if (!cancelled && draft) {
          setFormState(draft.formState);
          setSuppliersInput(draft.suppliersInput);
        }
      } catch {
        // Ignore draft loading errors; the form keeps its current state.
      }
    };

    const hydrate = async () => {
      if (editingId) {
        try {
          const data = await repository.getById(editingId);
          if (!cancelled && data) {
            setFormState(data);
            setSuppliersInput(Array.isArray(data.suppliers) ? data.suppliers.join(', ') : '');
            setCalcParamsRef.current(prev => ({
              ...prev,
              country: (data.country as Country) || prev.country,
              supplierPrice: Number(data.supplierPrice) || 0,
            }));
          }
        } catch {
          if (!cancelled) {
            toastNotifier.error('Error al cargar el análisis');
          }
        }
      }
      await applyDraft();
      if (!cancelled) {
        hydratedRef.current = true;
      }
    };

    hydrate();
    return () => { cancelled = true; };
  }, [editingId, repository, draftStore, draftKey]);

  useEffect(() => {
    if (!hydratedRef.current || isSubmitting) return;
    const timer = setTimeout(() => {
      draftStore.save(draftKey, {
        formState,
        suppliersInput,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [formState, suppliersInput, draftKey, draftStore, isSubmitting]);

  const setField = useCallback(<K extends keyof Analysis>(field: K, value: Analysis[K]) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  }, []);

  const setSuppliersInputValue = useCallback((value: string) => {
    setSuppliersInput(value);
  }, []);

  const setCalcParam = useCallback(<K extends keyof CalcParams>(field: K, value: CalcParams[K]) => {
    setCalcParamsRef.current(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleCountryChange = useCallback((country: Country) => {
    const baseFreightVal = getValueForCountry(country, config.freightCosts) ?? priceCalculator.getDefaultConstants(country).baseFreight ?? null;
    const costAdmVal = getValueForCountry(country, config.adminCosts) ?? 0;
    const fulfillmentCostVal = getValueForCountry(country, config.fulfillmentCosts) ?? 0;
    const constants = priceCalculator.getDefaultConstants(country);

    setCalcParams(prev => ({
      ...prev,
      country,
      baseFreight: baseFreightVal,
      costAdm: costAdmVal,
      fulfillmentCost: fulfillmentCostVal,
      cpa2: constants.cpa2 || null,
    }));

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('selectedCountry', country);
    }
  }, [config, priceCalculator, setCalcParams]);

  const handleFileChange = useCallback(async (file: File) => {
    const validationError = validateImageFile(file, 2);
    if (validationError) {
      toastNotifier.error(validationError);
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      setField('photo', base64);
      toastNotifier.success('Imagen de producto cargada correctamente');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      toastNotifier.error(`Error al procesar imagen: ${message}`);
    }
  }, [setField, toastNotifier]);

  const handleReferenceImagesChange = useCallback(async (files: FileList) => {
    const current = formState.referenceImages || [];
    const remainingSlots = 4 - current.length;

    if (remainingSlots <= 0) {
      toastNotifier.error('Máximo 4 imágenes de referencia permitidas');
      return;
    }

    const filesToProcess: File[] = [];
    for (let i = 0; i < Math.min(files.length, remainingSlots); i++) {
      filesToProcess.push(files[i]);
    }

    const results: string[] = [];
    const errors: string[] = [];

    for (const file of filesToProcess) {
      const validationError = validateImageFile(file, 2);
      if (validationError) {
        errors.push(validationError);
        continue;
      }
      try {
        const base64 = await fileToBase64(file);
        results.push(base64);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error desconocido';
        errors.push(`Error al procesar "${file.name}": ${message}`);
      }
    }

    if (results.length > 0) {
      setFormState(prev => ({
        ...prev,
        referenceImages: [...(prev.referenceImages || []), ...results],
      }));
      toastNotifier.success(`${results.length} imagen(es) de referencia agregada(s)`);
    }

    if (errors.length > 0) {
      toastNotifier.error(errors.join('. '));
    }
  }, [formState.referenceImages, toastNotifier]);

  const removeReferenceImage = useCallback((index: number) => {
    setFormState(prev => ({
      ...prev,
      referenceImages: (prev.referenceImages || []).filter((_, i) => i !== index),
    }));
  }, []);

  const removePhoto = useCallback(() => {
    setField('photo', '');
  }, [setField]);

  const scoreResult = useMemo(() => productScorer.evaluate(formState, suppliersInput), [productScorer, formState, suppliersInput]);

  const calcResult = useMemo(() => priceCalculator.calculate(calcParams), [priceCalculator, calcParams]);

  const saveProduct = useCallback(async () => {
    setIsSubmitting(true);
    try {
      AnalysisFormValidator.validate(formState, suppliersInput);

      const currentScore = productScorer.evaluate(formState, suppliersInput);

      const parsedData: Partial<Analysis> = {
        ...formState,
        suppliers: SuppliersParser.parse(suppliersInput),
        score: currentScore.scoreFinal,
        result: currentScore.result,
        category: currentScore.category,
        marketplaceMessage: currentScore.marketMessage,
        twoUnitOffer: calcResult.twoUnitOffer,
        threeUnitOffer: calcResult.threeUnitOffer,
      };

      if (editingId) {
        parsedData.id = editingId;
      }

      await repository.save(parsedData);
      toastNotifier.success(editingId ? 'Análisis actualizado exitosamente' : 'Análisis guardado exitosamente');
      await draftStore.clear(draftKey).catch(() => {});
      resetForm();
      onSaved?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al guardar el producto';
      toastNotifier.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [formState, suppliersInput, editingId, repository, toastNotifier, resetForm, onSaved, draftStore, draftKey]);

  return {
    formState,
    suppliersInput,
    scoreResult,
    calcParams,
    calcResult,
    config,
    isEditing: !!editingId,
    isSubmitting,
    setField,
    setSuppliersInput: setSuppliersInputValue,
    setCalcParam,
    handleCountryChange,
    handleFileChange,
    handleReferenceImagesChange,
    removeReferenceImage,
    removePhoto,
    resetForm,
    saveProduct,
  };
}
