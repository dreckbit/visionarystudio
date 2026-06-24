import React from 'react';
import { Search, ExternalLink, Edit, Trash2 } from 'lucide-react';
import { StoreTrackingEntry } from '@/types';
import { sanitizeUrl } from '@/utils/sanitize';

export interface StoreCardListProps {
  stores: StoreTrackingEntry[];
  filterStoreSearch: string;
  onFilterStoreSearchChange: (value: string) => void;
  onEdit: (item: StoreTrackingEntry) => void;
  onDelete: (id: string) => void;
}

export const StoreCardList: React.FC<StoreCardListProps> = ({
  stores,
  filterStoreSearch,
  onFilterStoreSearchChange,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4">
      {/* SEARCH AND TITLE BAR */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
        <div>
          <h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-750 dark:text-zinc-350 flex items-center gap-2">
            Monitoreo y Seguimiento Activo ({stores.length})
          </h4>
          <p className="text-[11px] text-zinc-400">Compara las tiendas de la competencia, revisa sus bibliotecas de anuncios y saca ideas ganadoras</p>
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Buscar producto, tienda o comentario..."
            value={filterStoreSearch}
            onChange={e => onFilterStoreSearchChange(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none transition-all font-semibold"
          />
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* LIST / CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(() => {
          const filtered = stores.filter(item => {
            const search = filterStoreSearch.toLowerCase().trim();
            if (!search) return true;
            return (
              (item.productName || '').toLowerCase().includes(search) ||
              (item.storeName || '').toLowerCase().includes(search) ||
              (item.comment || '').toLowerCase().includes(search) ||
              (item.fanPage || '').toLowerCase().includes(search)
            );
          });

          return filtered.map(item => (
            <div
              key={item.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col gap-4 relative overflow-hidden text-left"
            >
              <div className="flex gap-4 w-full">
                {/* PRODUCT PHOTO — only show if there's a photo */}
                {sanitizeUrl(item.photo || '') && (
                  <div className="shrink-0 bg-transparent">
                    <div className="w-20 h-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent flex items-center justify-center p-0.5">
                      <img src={sanitizeUrl(item.photo || '') || ''} alt={item.productName} className="w-full h-full object-cover rounded-lg" />
                    </div>
                  </div>
                )}

                {/* CORE DATA AND LINKS */}
                <div className="space-y-2 flex-1 min-w-0 bg-transparent">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded">
                      Visto el: {item.viewedAt}
                    </span>
                    {item.storeName && (
                      <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded">
                        Tienda: {item.storeName}
                      </span>
                    )}
                  </div>

                  {item.productName && (
                    <h5 className="font-black text-sm text-zinc-850 dark:text-zinc-100 truncate">
                      {item.productName}
                    </h5>
                  )}

                  {item.comment && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-450 leading-relaxed font-semibold bg-zinc-50/50 dark:bg-zinc-950/40 p-2.5 rounded-xl border border-zinc-150 dark:border-zinc-850">
                      {item.comment}
                    </p>
                  )}

                  {/* LINKS IN ROW */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sanitizeUrl(item.storeLink || '') && (
                      <a
                        href={sanitizeUrl(item.storeLink || '') || ''}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-teal-600 hover:text-teal-700 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 dark:text-teal-400 dark:hover:text-teal-300 rounded-lg transition-all"
                      >
                        <span>Ver Tienda</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {sanitizeUrl(item.fanPageLink || '') && (
                      <a
                        href={sanitizeUrl(item.fanPageLink || '') || ''}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-zinc-600 hover:text-indigo-600 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 border border-zinc-200 dark:border-zinc-800 dark:text-zinc-450 dark:hover:text-zinc-200 rounded-lg transition-all"
                      >
                        <span>FanPage {item.fanPage ? `(${item.fanPage.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)})` : ''}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {sanitizeUrl(item.fbAdLibraryLink || '') && (
                      <a
                        href={sanitizeUrl(item.fbAdLibraryLink || '') || ''}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold bg-zinc-50 dark:bg-zinc-950 text-indigo-600 border border-indigo-100 dark:border-indigo-950 rounded-lg hover:border-indigo-300 dark:hover:border-indigo-900 transition-all font-semibold"
                      >
                        <span>Facebook Ads</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {sanitizeUrl(item.tiktokAdLibraryLink || '') && (
                      <a
                        href={sanitizeUrl(item.tiktokAdLibraryLink || '') || ''}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold bg-zinc-50 dark:bg-zinc-950 text-emerald-600 border border-emerald-100 dark:border-emerald-950 rounded-lg hover:border-emerald-300 dark:hover:border-emerald-950 transition-all font-semibold"
                      >
                        <span>TikTok Ads</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* ACTIONS ROW - AT THE BOTTOM */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/65 w-full bg-transparent">
                <button
                  onClick={() => onEdit(item)}
                  className="px-3.5 py-1.5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-455 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                  title="Editar registro"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  onClick={() => onDelete(item.id)}
                  className="px-3.5 py-1.5 border border-rose-100 dark:border-rose-955 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                  title="Eliminar registro"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          ));
        })()}

        {stores.length === 0 && (
          <div className="col-span-1 md:col-span-2 py-12 text-center text-zinc-400 font-medium bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl">
            No tienes tiendas registradas en seguimiento. Usa el formulario superior para comenzar.
          </div>
        )}
      </div>
    </div>
  );
};
