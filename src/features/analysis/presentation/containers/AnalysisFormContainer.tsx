import React from 'react';
import { CalcParams, Country } from '@/types';
import { AnalysisRepository } from '../../domain/ports/AnalysisRepository';
import { PriceCalculator } from '../../domain/ports/PriceCalculator';
import { ProductScorer } from '../../domain/ports/ProductScorer';
import { ToastNotifier } from '../../domain/ports/ToastNotifier';
import { ConfigProvider } from '../../domain/ports/ConfigProvider';
import { AnalysisDraftStore } from '../../domain/ports/AnalysisDraftStore';
import { useAnalysisForm } from '../../application/hooks/useAnalysisForm';
import { AnalysisForm } from '../components/AnalysisForm';

type ConfigKey =
  | 'developers' | 'stores' | 'collections' | 'actions'
  | 'platforms' | 'offerTypes';

export interface AnalysisFormContainerProps {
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
  onManageConfig?: (key: ConfigKey) => void;
  onDeleteRequest?: (id: number) => void;
}

export const AnalysisFormContainer = React.memo<AnalysisFormContainerProps>(function AnalysisFormContainer({
  editingId,
  repository,
  priceCalculator,
  productScorer,
  toastNotifier,
  configProvider,
  draftStore,
  calcParams,
  onCalcParamsChange,
  onSaved,
  onReset,
  onManageConfig,
  onDeleteRequest,
}) {
  const form = useAnalysisForm({
    editingId,
    repository,
    priceCalculator,
    productScorer,
    toastNotifier,
    configProvider,
    draftStore,
    calcParams,
    onCalcParamsChange,
    onSaved,
    onReset,
  });

  return (
    <AnalysisForm
      formState={form.formState}
      suppliersInput={form.suppliersInput}
      scoreResult={form.scoreResult}
      calcParams={form.calcParams}
      calcResult={form.calcResult}
      config={form.config}
      isEditing={form.isEditing}
      isSubmitting={form.isSubmitting}
      setField={form.setField}
      setSuppliersInput={form.setSuppliersInput}
      setCalcParam={form.setCalcParam}
      handleCountryChange={form.handleCountryChange}
      handleFileChange={form.handleFileChange}
      handleReferenceImagesChange={form.handleReferenceImagesChange}
      removeReferenceImage={form.removeReferenceImage}
      removePhoto={form.removePhoto}
      resetForm={form.resetForm}
      saveProduct={form.saveProduct}
      onManageConfig={onManageConfig}
      onDeleteRequest={editingId ? () => onDeleteRequest?.(editingId) : undefined}
    />
  );
});
