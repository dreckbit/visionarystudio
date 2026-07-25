import { useMemo, useState, useCallback, ChangeEvent } from 'react';
import { Analysis } from '@/types';
import { HistoryRepository } from '../domain/ports/HistoryRepository';
import { FileExporter } from '../domain/ports/FileExporter';
import { FileImporter } from '../domain/ports/FileImporter';
import { ConfirmationDialog } from '../domain/ports/ConfirmationDialog';
import { HistoryNavigator } from '../domain/ports/HistoryNavigator';
import { ToastNotifier } from '@/features/analysis/domain/ports/ToastNotifier';
import { AiPromptGenerator } from '../domain/ports/AiPromptGenerator';
import { ProductDataFormatter } from '../domain/ports/ProductDataFormatter';
import { filterProducts } from './filterProducts';

export interface UseHistoryOptions {
  products: Analysis[];
  repository: HistoryRepository;
  fileExporter: FileExporter;
  fileImporter: FileImporter;
  confirmationDialog: ConfirmationDialog;
  aiPromptGenerator: AiPromptGenerator;
  productDataFormatter: ProductDataFormatter;
  toastNotifier: ToastNotifier;
  navigator: HistoryNavigator;
  onDataChange: () => void;
}

export interface UseHistoryReturn {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  filterCollection: string;
  setFilterCollection: (value: string) => void;
  filterVerdict: string;
  setFilterVerdict: (value: string) => void;
  filteredProducts: Analysis[];
  detailItem: Analysis | null;
  setDetailItem: (product: Analysis | null) => void;
  isCopyingPrompt: boolean;
  isCopyingProductData: boolean;
  handleExportAll: () => void;
  handleImport: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleClear: () => void;
  handleView: (product: Analysis) => void;
  handleCloseDetail: () => void;
  handleCopyPrompt: (product: Analysis) => Promise<void>;
  handleCopyProductData: (product: Analysis) => Promise<void>;
  handleEdit: (id: number) => void;
  handleLaunch: (product: Analysis) => void;
}

export function useHistory(options: UseHistoryOptions): UseHistoryReturn {
  const {
    products,
    repository,
    fileExporter,
    fileImporter,
    confirmationDialog,
    aiPromptGenerator,
    productDataFormatter,
    toastNotifier,
    navigator,
    onDataChange,
  } = options;

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCollection, setFilterCollection] = useState('');
  const [filterVerdict, setFilterVerdict] = useState('');
  const [detailItem, setDetailItem] = useState<Analysis | null>(null);
  const [isCopyingPrompt, setIsCopyingPrompt] = useState(false);
  const [isCopyingProductData, setIsCopyingProductData] = useState(false);

  const filteredProducts = useMemo(
    () =>
      filterProducts(products, {
        searchTerm,
        collection: filterCollection,
        verdict: filterVerdict,
      }),
    [products, searchTerm, filterCollection, filterVerdict]
  );

  const handleExportAll = useCallback(() => {
    if (products.length === 0) {
      toastNotifier.error('No hay productos para exportar');
      return;
    }
    fileExporter.exportAll(products);
    toastNotifier.success('Exportación completada');
  }, [products, fileExporter, toastNotifier]);

  const handleImport = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || !files[0]) return;

      try {
        const items = await fileImporter.import(files[0]);
        let successCount = 0;
        for (const raw of items) {
          await repository.save(raw);
          successCount++;
        }
        toastNotifier.success(`${successCount} producto(s) importado(s) correctamente`);
        onDataChange();
      } catch (err: any) {
        toastNotifier.error(
          'Error en formato de archivo de importación: ' + (err.message || 'desconocido')
        );
      }
      e.target.value = '';
    },
    [fileImporter, repository, toastNotifier, onDataChange]
  );

  const handleClear = useCallback(() => {
    confirmationDialog.confirm({
      title: 'Limpiar base de datos',
      message:
        '¿Estás seguro de que deseas eliminar TODOS los análisis guardados? Esta acción es definitiva y vaciará permanentemente tu historial.',
      action: async () => {
        try {
          await repository.clearAll();
          toastNotifier.success('Base de datos vaciada por completo');
          onDataChange();
        } catch (err: any) {
          toastNotifier.error(err.message || 'Error al limpiar la base de datos');
        }
      },
    });
  }, [repository, confirmationDialog, toastNotifier, onDataChange]);

  const handleView = useCallback((product: Analysis) => {
    setDetailItem(product);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setDetailItem(null);
  }, []);

  const handleCopyPrompt = useCallback(
    async (product: Analysis) => {
      setIsCopyingPrompt(true);
      toastNotifier.success('Cargando prompt maestro...');
      try {
        const text = await aiPromptGenerator.generate(product);
        await globalThis.navigator.clipboard.writeText(text);
        toastNotifier.success('Prompt maestro con datos del producto copiado al portapapeles 🚀');
      } catch (err: any) {
        toastNotifier.error(err.message || 'Error al cargar el prompt maestro');
      } finally {
        setIsCopyingPrompt(false);
      }
    },
    [aiPromptGenerator, toastNotifier]
  );

  const handleCopyProductData = useCallback(
    async (product: Analysis) => {
      setIsCopyingProductData(true);
      try {
        const text = productDataFormatter.format(product);
        await globalThis.navigator.clipboard.writeText(text);
        toastNotifier.success('Datos del producto copiados al portapapeles');
      } catch (err: any) {
        toastNotifier.error(err.message || 'Error al copiar los datos del producto');
      } finally {
        setIsCopyingProductData(false);
      }
    },
    [productDataFormatter, toastNotifier]
  );

  const handleEdit = useCallback(
    (id: number) => {
      navigator.edit(id);
    },
    [navigator]
  );

  const handleLaunch = useCallback(
    (product: Analysis) => {
      navigator.launch(product);
    },
    [navigator]
  );

  return {
    searchTerm,
    setSearchTerm,
    filterCollection,
    setFilterCollection,
    filterVerdict,
    setFilterVerdict,
    filteredProducts,
    detailItem,
    setDetailItem,
    isCopyingPrompt,
    isCopyingProductData,
    handleExportAll,
    handleImport,
    handleClear,
    handleView,
    handleCloseDetail,
    handleCopyPrompt,
    handleCopyProductData,
    handleEdit,
    handleLaunch,
  };
}
