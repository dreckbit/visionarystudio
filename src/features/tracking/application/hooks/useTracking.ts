import { useMemo, useState, useCallback, Dispatch, SetStateAction, FormEvent, ChangeEvent } from 'react';
import { StoreTrackingEntry, KeywordTrackingEntry } from '@/types';
import { TrackingRepository } from '../../domain/ports/TrackingRepository';
import { ConfirmationDialog } from '../../domain/ports/ConfirmationDialog';
import { ToastNotifier } from '@/features/analysis/domain/ports/ToastNotifier';

export interface UseTrackingOptions {
  repository: TrackingRepository;
  confirmationDialog: ConfirmationDialog;
  toastNotifier: ToastNotifier;
}

export interface UseTrackingReturn {
  // State (6)
  storeTrackingList: StoreTrackingEntry[];
  setStoreTrackingList: Dispatch<SetStateAction<StoreTrackingEntry[]>>;
  keywordTrackingList: KeywordTrackingEntry[];
  setKeywordTrackingList: Dispatch<SetStateAction<KeywordTrackingEntry[]>>;
  newKeywordText: string;
  setNewKeywordText: (value: string) => void;
  editingStoreCheckId: string | null;
  filterStoreSearch: string;
  setFilterStoreSearch: (value: string) => void;
  storeForm: Partial<StoreTrackingEntry>;
  setStoreForm: Dispatch<SetStateAction<Partial<StoreTrackingEntry>>>;

  // Derived
  filteredStores: StoreTrackingEntry[];

  // Handlers (9)
  handleAddKeyword: (e?: FormEvent) => Promise<void>;
  handleToggleKeyword: (id: string) => Promise<void>;
  handleDeleteKeyword: (id: string) => Promise<void>;
  handleResetKeywordsToday: () => Promise<void>;
  handleSaveStoreCheck: (e?: FormEvent) => Promise<void>;
  handleEditStoreCheck: (item: StoreTrackingEntry) => void;
  handleDeleteStoreCheck: (id: string) => void;
  handleCancelStoreCheckEdit: () => void;
  handleStoreFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

export function useTracking(options: UseTrackingOptions): UseTrackingReturn {
  const { repository, confirmationDialog, toastNotifier } = options;

  // ──────────────────────────────────────────────
  // State (6) — initialized empty; App.tsx populates via refreshAllData
  // ──────────────────────────────────────────────
  const [storeTrackingList, setStoreTrackingList] = useState<StoreTrackingEntry[]>([]);
  const [keywordTrackingList, setKeywordTrackingList] = useState<KeywordTrackingEntry[]>([]);
  const [newKeywordText, setNewKeywordText] = useState('');
  const [editingStoreCheckId, setEditingStoreCheckId] = useState<string | null>(null);
  const [filterStoreSearch, setFilterStoreSearch] = useState('');
  const [storeForm, setStoreForm] = useState<Partial<StoreTrackingEntry>>({
    productName: '',
    storeName: '',
    storeLink: '',
    fanPage: '',
    fanPageLink: '',
    fbAdLibraryLink: '',
    tiktokAdLibraryLink: '',
    comment: '',
    photo: '',
    viewedAt: new Date().toISOString().split('T')[0],
  });

  // ──────────────────────────────────────────────
  // Derived — BUG FIX: English property names only
  // ──────────────────────────────────────────────
  const filteredStores = useMemo(() => {
    const query = filterStoreSearch.toLowerCase().trim();
    if (!query) return storeTrackingList;
    return storeTrackingList.filter(
      (item) =>
        item.productName.toLowerCase().includes(query) ||
        item.storeName.toLowerCase().includes(query) ||
        item.comment.toLowerCase().includes(query) ||
        item.fanPage.toLowerCase().includes(query)
    );
  }, [storeTrackingList, filterStoreSearch]);

  // ──────────────────────────────────────────────
  // Handler — Cancel Store Check Edit
  // ──────────────────────────────────────────────
  const handleCancelStoreCheckEdit = useCallback(() => {
    setEditingStoreCheckId(null);
    setStoreForm({
      productName: '',
      storeName: '',
      storeLink: '',
      fanPage: '',
      fanPageLink: '',
      fbAdLibraryLink: '',
      tiktokAdLibraryLink: '',
      comment: '',
      photo: '',
      viewedAt: new Date().toISOString().split('T')[0],
    });
  }, []);

  // ──────────────────────────────────────────────
  // Handlers — Keyword Daily Checklist
  // ──────────────────────────────────────────────
  const handleAddKeyword = useCallback(
    async (e?: FormEvent) => {
      if (e) e.preventDefault();
      const txt = newKeywordText.trim();
      if (!txt) return;

      const newKw: KeywordTrackingEntry = {
        id: Date.now().toString(),
        text: txt,
        used: false,
      };

      const updated = [newKw, ...keywordTrackingList];
      setKeywordTrackingList(updated);
      setNewKeywordText('');

      try {
        await repository.saveKeywordTracking(updated);
        toastNotifier.success('Palabra clave de búsqueda agregada');
      } catch (err: any) {
        toastNotifier.error(err.message || 'Error al guardar la palabra clave');
      }
    },
    [newKeywordText, keywordTrackingList, repository, toastNotifier]
  );

  const handleToggleKeyword = useCallback(
    async (id: string) => {
      const updated = keywordTrackingList.map((kw) => {
        if (kw.id === id) {
          return { ...kw, used: !kw.used };
        }
        return kw;
      });
      setKeywordTrackingList(updated);

      try {
        await repository.saveKeywordTracking(updated);
      } catch (err: any) {
        toastNotifier.error(err.message || 'Error al actualizar la palabra clave');
      }
    },
    [keywordTrackingList, repository, toastNotifier]
  );

  const handleDeleteKeyword = useCallback(
    async (id: string) => {
      const updated = keywordTrackingList.filter((kw) => kw.id !== id);
      setKeywordTrackingList(updated);

      try {
        await repository.saveKeywordTracking(updated);
        toastNotifier.success('Palabra clave eliminada');
      } catch (err: any) {
        toastNotifier.error(err.message || 'Error al eliminar la palabra clave');
      }
    },
    [keywordTrackingList, repository, toastNotifier]
  );

  const handleResetKeywordsToday = useCallback(async () => {
    const updated = keywordTrackingList.map((kw) => ({ ...kw, used: false }));
    setKeywordTrackingList(updated);

    try {
      await repository.saveKeywordTracking(updated);
      toastNotifier.success('Checklist diaria restablecida (todas desactivadas)');
    } catch (err: any) {
      toastNotifier.error(err.message || 'Error al restablecer el checklist');
    }
  }, [keywordTrackingList, repository, toastNotifier]);

  // ──────────────────────────────────────────────
  // Handlers — Competitor Store Tracking CRUD
  // ──────────────────────────────────────────────
  const handleSaveStoreCheck = useCallback(
    async (e?: FormEvent) => {
      if (e) e.preventDefault();

      if (!storeForm.productName?.trim() && !storeForm.storeName?.trim()) {
        toastNotifier.error('Ingresa al menos el nombre del producto o de la tienda');
        return;
      }

      try {
        let updated: StoreTrackingEntry[];
        const isEditing = !!editingStoreCheckId;

        if (isEditing) {
          updated = storeTrackingList.map((item) => {
            if (item.id === editingStoreCheckId) {
              return {
                ...item,
                viewedAt: storeForm.viewedAt || new Date().toISOString().split('T')[0],
                productName: (storeForm.productName || '').trim(),
                storeName: (storeForm.storeName || '').trim(),
                storeLink: (storeForm.storeLink || '').trim(),
                fanPage: (storeForm.fanPage || '').trim(),
                fanPageLink: (storeForm.fanPageLink || '').trim(),
                fbAdLibraryLink: (storeForm.fbAdLibraryLink || '').trim(),
                tiktokAdLibraryLink: (storeForm.tiktokAdLibraryLink || '').trim(),
                comment: (storeForm.comment || '').trim(),
                photo: storeForm.photo || '',
              };
            }
            return item;
          });
          toastNotifier.success('Registro de tienda actualizado');
        } else {
          const newItem: StoreTrackingEntry = {
            id: Date.now().toString(),
            viewedAt: storeForm.viewedAt || new Date().toISOString().split('T')[0],
            productName: (storeForm.productName || '').trim(),
            storeName: (storeForm.storeName || '').trim(),
            storeLink: (storeForm.storeLink || '').trim(),
            fanPage: (storeForm.fanPage || '').trim(),
            fanPageLink: (storeForm.fanPageLink || '').trim(),
            fbAdLibraryLink: (storeForm.fbAdLibraryLink || '').trim(),
            tiktokAdLibraryLink: (storeForm.tiktokAdLibraryLink || '').trim(),
            comment: (storeForm.comment || '').trim(),
            photo: storeForm.photo || '',
          };
          updated = [newItem, ...storeTrackingList];
          toastNotifier.success('Nueva tienda agregada al seguimiento');
        }

        setStoreTrackingList(updated);
        await repository.saveStoreTracking(updated);
        handleCancelStoreCheckEdit();
      } catch (err: any) {
        toastNotifier.error('Error al guardar store: ' + (err.message || 'desconocido'));
      }
    },
    [storeForm, editingStoreCheckId, storeTrackingList, repository, toastNotifier, handleCancelStoreCheckEdit]
  );

  const handleEditStoreCheck = useCallback((item: StoreTrackingEntry) => {
    setEditingStoreCheckId(item.id);
    setStoreForm({
      productName: item.productName,
      storeName: item.storeName,
      storeLink: item.storeLink || '',
      fanPage: item.fanPage,
      fanPageLink: item.fanPageLink,
      fbAdLibraryLink: item.fbAdLibraryLink,
      tiktokAdLibraryLink: item.tiktokAdLibraryLink,
      comment: item.comment,
      photo: item.photo || '',
      viewedAt: item.viewedAt,
    });
    const element = document.getElementById('form-seguimiento-tiendas');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleDeleteStoreCheck = useCallback(
    (id: string) => {
      confirmationDialog.confirm({
        title: 'Eliminar seguimiento',
        message: '¿Estás seguro de que deseas eliminar este registro de tienda?',
        action: async () => {
          const updated = storeTrackingList.filter((item) => item.id !== id);
          setStoreTrackingList(updated);
          try {
            await repository.saveStoreTracking(updated);
            toastNotifier.success('Tienda eliminada del seguimiento');
            if (editingStoreCheckId === id) {
              handleCancelStoreCheckEdit();
            }
          } catch (err: any) {
            toastNotifier.error(err.message || 'Error al eliminar tienda');
          }
        },
      });
    },
    [storeTrackingList, editingStoreCheckId, repository, confirmationDialog, toastNotifier, handleCancelStoreCheckEdit]
  );

  // ──────────────────────────────────────────────
  // Handler — File Upload (max 2MB, base64 data URL)
  // ──────────────────────────────────────────────
  const handleStoreFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (file.size > 2 * 1024 * 1024) {
        toastNotifier.error('La imagen no puede superar los 2MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setStoreForm((prev) => ({ ...prev, photo: event.target?.result as string }));
      };
      reader.readAsDataURL(file);
    },
    [toastNotifier]
  );

  // ──────────────────────────────────────────────
  // Return
  // ──────────────────────────────────────────────
  return {
    // State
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

    // Derived
    filteredStores,

    // Handlers
    handleAddKeyword,
    handleToggleKeyword,
    handleDeleteKeyword,
    handleResetKeywordsToday,
    handleSaveStoreCheck,
    handleEditStoreCheck,
    handleDeleteStoreCheck,
    handleCancelStoreCheckEdit,
    handleStoreFileChange,
  };
}
