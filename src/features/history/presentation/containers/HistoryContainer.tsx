import React from 'react';
import { Analysis } from '@/types';
import { HistoryRepository } from '../../domain/ports/HistoryRepository';
import { FileExporter } from '../../domain/ports/FileExporter';
import { FileImporter } from '../../domain/ports/FileImporter';
import { ConfirmationDialog } from '../../domain/ports/ConfirmationDialog';
import { AiPromptGenerator } from '../../domain/ports/AiPromptGenerator';
import { HistoryNavigator } from '../../domain/ports/HistoryNavigator';
import { HistoryConfigProvider } from '../../domain/ports/HistoryConfigProvider';
import { ToastNotifier } from '@/features/analysis/domain/ports/ToastNotifier';
import { useHistory } from '../../application/useHistory';
import { HistoryToolbar } from '../components/HistoryToolbar';
import { HistoryTable } from '../components/HistoryTable';
import { HistoryDetailDrawer } from '../components/HistoryDetailDrawer';

export interface HistoryContainerProps {
  products: Analysis[];
  repository: HistoryRepository;
  configProvider: HistoryConfigProvider;
  fileExporter: FileExporter;
  fileImporter: FileImporter;
  confirmationDialog: ConfirmationDialog;
  aiPromptGenerator: AiPromptGenerator;
  toastNotifier: ToastNotifier;
  navigator: HistoryNavigator;
  onDataChange: () => void;
}

export const HistoryContainer: React.FC<HistoryContainerProps> = (props) => {
  const {
    products,
    repository,
    configProvider,
    fileExporter,
    fileImporter,
    confirmationDialog,
    aiPromptGenerator,
    toastNotifier,
    navigator,
    onDataChange,
  } = props;

  const {
    searchTerm,
    setSearchTerm,
    filterCollection,
    setFilterCollection,
    filterVerdict,
    setFilterVerdict,
    filteredProducts,
    detailItem,
    isCopyingPrompt,
    handleExportAll,
    handleImport,
    handleClear,
    handleView,
    handleCloseDetail,
    handleCopyPrompt,
    handleEdit,
    handleLaunch,
  } = useHistory({
    products,
    repository,
    fileExporter,
    fileImporter,
    confirmationDialog,
    aiPromptGenerator,
    toastNotifier,
    navigator,
    onDataChange,
  });

  const collections = configProvider.getCollections();

  return (
    <div className="space-y-6">
      <HistoryToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filterCollection={filterCollection}
        onFilterCollectionChange={setFilterCollection}
        filterVerdict={filterVerdict}
        onFilterVerdictChange={setFilterVerdict}
        collections={collections}
        onExportAll={handleExportAll}
        onImport={handleImport}
        onClear={handleClear}
      />

      <HistoryTable
        products={filteredProducts}
        onView={handleView}
        onEdit={handleEdit}
        onLaunch={handleLaunch}
      />

      <HistoryDetailDrawer
        item={detailItem}
        isCopyingPrompt={isCopyingPrompt}
        onClose={handleCloseDetail}
        onExportSingle={(item) => fileExporter.exportSingle(item)}
        onCopyPrompt={handleCopyPrompt}
        onCopyLink={(text) => {
          globalThis.navigator.clipboard.writeText(text);
          toastNotifier.success('Enlace copiado');
        }}
        onEdit={handleEdit}
        onLaunch={handleLaunch}
      />
    </div>
  );
};
