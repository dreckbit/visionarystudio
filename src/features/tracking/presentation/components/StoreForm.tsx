import React from 'react';
import { FileUp, Save, X } from 'lucide-react';
import { StoreTrackingEntry } from '@/types';

export interface StoreFormProps {
  storeForm: Partial<StoreTrackingEntry>;
  editingStoreCheckId: string | null;
  onStoreFormChange: (field: string, value: string) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e?: React.FormEvent) => void;
  onCancelEdit: () => void;
  onClearPhoto: () => void;
  sanitizeImageUrl: (url?: string) => string | null;
}

export const StoreForm: React.FC<StoreFormProps> = ({
  storeForm,
  editingStoreCheckId,
  onStoreFormChange,
  onFileChange,
  onSubmit,
  onCancelEdit,
  onClearPhoto,
  sanitizeImageUrl,
}) => {
  return (
    <div id="form-seguimiento-tiendas" className="lg:col-span-8 space-y-6">
      <form
        onSubmit={onSubmit}
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden text-left"
      >
        <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2 bg-transparent">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300 bg-transparent">
              {editingStoreCheckId ? 'Editar Tienda en Monitoreo' : 'Registrar Nueva Tienda en Monitoreo'}
            </h3>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* ROW 1: PRODUCT & STORE */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Producto Monitoreado</label>
              <input
                type="text"
                placeholder="p. ej. Cepillo Alisador de Cabello"
                value={storeForm.productName || ''}
                onChange={e => onStoreFormChange('productName', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-zinc-800 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Nombre de la Tienda</label>
              <input
                type="text"
                placeholder="p. ej. Bellahair Store"
                value={storeForm.storeName || ''}
                onChange={e => onStoreFormChange('storeName', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-zinc-800 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Dirección Internet (URL)</label>
              <input
                type="url"
                placeholder="https://bellahairstore.com"
                value={storeForm.storeLink || ''}
                onChange={e => onStoreFormChange('storeLink', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-zinc-800 dark:text-zinc-100 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Fecha de Avistamiento</label>
              <input
                type="date"
                value={storeForm.viewedAt || ''}
                onChange={e => onStoreFormChange('viewedAt', e.target.value)}
                onClick={e => {
                  try {
                    (e.target as any).showPicker();
                  } catch (_) {}
                }}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all cursor-pointer font-semibold text-zinc-800 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* ROW 2: FANPAGE DETAILS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Fan Page en Facebook (Nombre)</label>
              <input
                type="text"
                placeholder="p. ej. Bellahair Colombia"
                value={storeForm.fanPage || ''}
                onChange={e => onStoreFormChange('fanPage', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Link de Fan Page (URL)</label>
              <input
                type="url"
                placeholder="https://facebook.com/bellahairco"
                value={storeForm.fanPageLink || ''}
                onChange={e => onStoreFormChange('fanPageLink', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-xs"
              />
            </div>
          </div>

          {/* ROW 3: AD LIBRARIES */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Facebook Ad Library Link (Vigías / Anuncios)</label>
              <input
                type="url"
                placeholder="https://facebook.com/ads/library/?active_status=all&..."
                value={storeForm.fbAdLibraryLink || ''}
                onChange={e => onStoreFormChange('fbAdLibraryLink', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">TikTok Creative Center / Ad Library Link</label>
              <input
                type="url"
                placeholder="https://ads.tiktok.com/business/creativecenter/..."
                value={storeForm.tiktokAdLibraryLink || ''}
                onChange={e => onStoreFormChange('tiktokAdLibraryLink', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-xs font-semibold"
              />
            </div>
          </div>

          {/* ROW 4: PHOTO UPLOAD AND NOTE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Foto de Referencia del Producto</label>
              <div className="flex items-center gap-3">
                <label className="flex-1 border-2 border-dashed border-zinc-250 dark:border-zinc-805 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-4 text-center cursor-pointer bg-transparent hover:bg-indigo-50/5 dark:hover:bg-indigo-950/10 transition-all">
                  <input type="file" accept="image/*" onChange={onFileChange} className="hidden" />
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-xs text-zinc-400 dark:text-zinc-500 font-semibold flex items-center gap-2 select-none">
                      <FileUp className="w-4 h-4 text-zinc-400" />
                      Cargar foto de producto
                    </span>
                  </div>
                </label>
                {sanitizeImageUrl(storeForm.photo) && (
                  <div className="relative group shrink-0">
                    <div className="w-16 h-16 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden flex items-center justify-center p-0.5 animate-fade-in">
                      <img src={sanitizeImageUrl(storeForm.photo) || ''} alt="preview" className="w-full h-full object-cover rounded-lg" />
                    </div>
                    <button
                      type="button"
                      onClick={onClearPhoto}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-xs flex items-center justify-center shadow-md hover:bg-rose-600 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Notas o Comentario Especial</label>
              <textarea
                rows={2}
                placeholder="Escribe comentarios, observaciones clave, precios vistos en su tienda o detalles del ángulo de venta..."
                value={storeForm.comment || ''}
                onChange={e => onStoreFormChange('comment', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all leading-relaxed text-zinc-800 dark:text-zinc-200 font-semibold"
              />
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="flex justify-end gap-2 pt-2">
            {editingStoreCheckId && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-extrabold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition cursor-pointer"
              >
                Cancelar Edición
              </button>
            )}
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs transition shadow-md shadow-indigo-600/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {editingStoreCheckId ? 'Actualizar Registro' : 'Guardar en Monitoreo'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
