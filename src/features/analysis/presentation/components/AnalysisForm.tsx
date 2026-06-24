import React from 'react';
import { Analysis, CalcParams, Country } from '@/types';
import { ScoreResult } from '@/utils/scoring';
import { CalcResults } from '@/types';
import { AnalysisConfig } from '../../domain/models/AnalysisConfig';
import { BasicInfoSection } from './BasicInfoSection';
import { FinanceSection } from './FinanceSection';
import { CriteriaSection } from './CriteriaSection';
import { DevelopmentSection } from './DevelopmentSection';
import { CampaignSection } from './CampaignSection';
import { ScoreDisplay } from './ScoreDisplay';
import { PriceSummary } from './PriceSummary';
import { ScoreBreakdown } from './ScoreBreakdown';
import { OperationalContext } from './OperationalContext';
import { ActionBar } from './ActionBar';

type ConfigKey = 'developers' | 'stores' | 'collections' | 'actions' | 'platforms' | 'offerTypes';

interface AnalysisFormProps {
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
  onManageConfig?: (key: ConfigKey) => void;
  onDeleteRequest?: () => void;
}

export const AnalysisForm = React.memo<AnalysisFormProps>(function AnalysisForm({
  formState,
  suppliersInput,
  scoreResult,
  calcResult,
  calcParams,
  config,
  isEditing,
  isSubmitting,
  setField,
  setSuppliersInput,
  setCalcParam,
  handleFileChange,
  handleReferenceImagesChange,
  removeReferenceImage,
  resetForm,
  saveProduct,
  onManageConfig,
  onDeleteRequest,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
      <div className="lg:col-span-3 space-y-6">
        <form onSubmit={e => { e.preventDefault(); saveProduct(); }} className="space-y-6">
          <BasicInfoSection
            formState={formState}
            platforms={config.platforms}
            onFieldChange={setField}
            onFileChange={handleFileChange}
            onManageConfig={onManageConfig}
          />

          <FinanceSection
            formState={formState}
            suppliersInput={suppliersInput}
            suppliersCount={suppliersInput.split(',').map(s => s.trim()).filter(Boolean).length}
            suggestedPrice={calcResult.suggestedPrice}
            calcSupplierPrice={calcParams.supplierPrice}
            onCalcSupplierPriceChange={(val) => setCalcParam('supplierPrice', val)}
            onFieldChange={setField}
            onSuppliersInputChange={setSuppliersInput}
          />

          <CriteriaSection
            formState={formState}
            onFieldChange={setField}
          />

          <DevelopmentSection
            formState={formState}
            offerTypes={config.offerTypes}
            onFieldChange={setField}
            onReferenceImagesChange={handleReferenceImagesChange}
            onRemoveReferenceImage={removeReferenceImage}
            onManageConfig={onManageConfig}
          />

          <CampaignSection
            formState={formState}
            stores={config.stores}
            collections={config.collections}
            actions={config.actions}
            developers={config.developers}
            onFieldChange={setField}
            onManageConfig={onManageConfig}
          />

          <ActionBar
            isEditing={isEditing}
            isSubmitting={isSubmitting}
            onNew={resetForm}
            onDelete={onDeleteRequest}
            onSave={saveProduct}
          />
        </form>
      </div>

      <div className="lg:col-span-2 space-y-6 lg:sticky lg:top-[90px]">
        <ScoreDisplay
          productName={formState.productName || ''}
          photo={formState.photo}
          scoreResult={scoreResult}
        />

        <ScoreBreakdown scoreResult={scoreResult} />

        <OperationalContext scoreResult={scoreResult} />

        <PriceSummary
          supplierPrice={formState.supplierPrice}
          sellPrice={formState.sellPrice}
          competitorPrice={formState.competitorPrice}
          suggestedPrice={calcResult.suggestedPrice}
        />
      </div>
    </div>
  );
});
