import React, { useEffect } from 'react';
import { TrackingRepository } from '../../domain/ports/TrackingRepository';
import { ConfirmationDialog } from '../../domain/ports/ConfirmationDialog';
import { ToastNotifier } from '@/features/analysis/domain/ports/ToastNotifier';
import { useTracking } from '../../application/hooks/useTracking';
import { KeywordChecklist } from '../components/KeywordChecklist';
import { StoreForm } from '../components/StoreForm';
import { StoreCardList } from '../components/StoreCardList';
import { sanitizeImageUrl } from '@/utils/sanitize';

export interface TrackingContainerProps {
  repository: TrackingRepository;
  confirmationDialog: ConfirmationDialog;
  toastNotifier: ToastNotifier;
}

export const TrackingContainer: React.FC<TrackingContainerProps> = (props) => {
  const {
    storeTrackingList,
    setStoreTrackingList,
    keywordTrackingList,
    setKeywordTrackingList,
    newKeywordText,
    setNewKeywordText,
    editingStoreCheckId,
    filterStoreSearch,
    setFilterStoreSearch,
    storeForm,
    setStoreForm,
    filteredStores,
    handleAddKeyword,
    handleToggleKeyword,
    handleDeleteKeyword,
    handleResetKeywordsToday,
    handleSaveStoreCheck,
    handleEditStoreCheck,
    handleDeleteStoreCheck,
    handleCancelStoreCheckEdit,
    handleStoreFileChange,
  } = useTracking({
    repository: props.repository,
    confirmationDialog: props.confirmationDialog,
    toastNotifier: props.toastNotifier,
  });

  // Load initial data from IndexedDB on mount
  useEffect(() => {
    props.repository.getStoreTracking().then(setStoreTrackingList);
    props.repository.getKeywordTracking().then(setKeywordTrackingList);
  }, [props.repository, setStoreTrackingList, setKeywordTrackingList]);

  const handleStoreFormChange = (field: string, value: string) => {
    setStoreForm(prev => ({ ...prev, [field]: value }));
  };

  const handleClearPhoto = () => {
    setStoreForm(prev => ({ ...prev, photo: '' }));
  };

  return (
    <div className="space-y-6">
      {/* 2-COLUMN GRID FOR INPUTS AND KEYWORDS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUMN 1: KEYWORDS DAILY CHECKLIST */}
        <div className="lg:col-span-4 space-y-6">
          <KeywordChecklist
            keywords={keywordTrackingList}
            newKeywordText={newKeywordText}
            onNewKeywordTextChange={setNewKeywordText}
            onAddKeyword={handleAddKeyword}
            onToggleKeyword={handleToggleKeyword}
            onDeleteKeyword={handleDeleteKeyword}
            onResetKeywordsToday={handleResetKeywordsToday}
          />
        </div>

        {/* COLUMN 2: STORE TRACK CRUD INPUT FORM */}
        <div id="form-seguimiento-tiendas" className="lg:col-span-8 space-y-6">
          <StoreForm
            storeForm={storeForm}
            editingStoreCheckId={editingStoreCheckId}
            onStoreFormChange={handleStoreFormChange}
            onFileChange={handleStoreFileChange}
            onSubmit={handleSaveStoreCheck}
            onCancelEdit={handleCancelStoreCheckEdit}
            onClearPhoto={handleClearPhoto}
            sanitizeImageUrl={sanitizeImageUrl}
          />
        </div>
      </div>

      {/* SEGUIMIENTO HISTORY TABLE / CARDS AREA */}
      <StoreCardList
        stores={filteredStores}
        filterStoreSearch={filterStoreSearch}
        onFilterStoreSearchChange={setFilterStoreSearch}
        onEdit={handleEditStoreCheck}
        onDelete={handleDeleteStoreCheck}
      />
    </div>
  );
};
