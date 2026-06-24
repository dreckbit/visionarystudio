import React, { useRef } from 'react';
import { Layers, Settings, X, FileUp } from 'lucide-react';
import { Analysis } from '@/types';
import CustomSelect from '@/components/CustomSelect';
import { sanitizeImageUrl } from '@/utils/sanitize';

interface BasicInfoSectionProps {
  formState: Partial<Analysis>;
  platforms: string[];
  onFieldChange: <K extends keyof Analysis>(field: K, value: Analysis[K]) => void;
  onFileChange: (file: File) => Promise<void>;
  onManageConfig?: (key: 'platforms') => void;
}

export const BasicInfoSection = React.memo<BasicInfoSectionProps>(function BasicInfoSection({
  formState,
  platforms,
  onFieldChange,
  onFileChange,
  onManageConfig,
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
      <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
        <Layers className="w-4 h-4 text-indigo-500" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Datos Básicos</h3>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Fecha</label>
            <input
              type="date"
              value={formState.date || ''}
              onChange={e => onFieldChange('date', e.target.value)}
              onClick={e => {
                try {
                  (e.target as HTMLInputElement).showPicker();
                } catch (_) {}
              }}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all cursor-pointer"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Nombre del Producto</label>
            <input
              type="text"
              placeholder="p. ej. Humidificador Ultrasónico"
              value={formState.productName || ''}
              onChange={e => onFieldChange('productName', e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Plataforma</label>
              <button
                type="button"
                onClick={() => onManageConfig?.('platforms')}
                className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                title="Gestionar plataformas disponibles"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomSelect
              value={formState.platform || ''}
              onChange={val => onFieldChange('platform', val)}
              placeholder="Seleccionar..."
              options={platforms.map(p => ({ value: p, label: p }))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Enlace o ID de Producto</label>
            <input
              type="text"
              placeholder="URL del catálogo o ID del proveedor"
              value={formState.productLink || ''}
              onChange={e => onFieldChange('productLink', e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Palabras Clave</label>
          <input
            type="text"
            placeholder="separadas por coma (ej. hogar, humidificador, bienestar)"
            value={formState.keywords || ''}
            onChange={e => onFieldChange('keywords', e.target.value)}
            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Imagen del Producto</label>
          <div className="flex items-center gap-3">
            <label className="flex-1 border-2 border-dashed border-zinc-250 dark:border-zinc-805 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-4 text-center cursor-pointer bg-transparent hover:bg-indigo-50/5 dark:hover:bg-indigo-950/10 transition-all">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) onFileChange(file);
                  if (e.target) e.target.value = '';
                }}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-xs text-zinc-400 dark:text-zinc-500 font-semibold flex items-center gap-2">
                  <FileUp className="w-4 h-4 text-zinc-400" />
                  Haz clic para seleccionar o arrastrar foto de producto
                </span>
              </div>
            </label>
            {sanitizeImageUrl(formState.photo) && (
              <div className="relative group shrink-0">
                <div className="w-16 h-16 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden flex items-center justify-center p-0.5">
                  <img src={sanitizeImageUrl(formState.photo)} alt="preview" className="w-full h-full object-cover rounded-lg" />
                </div>
                <button
                  type="button"
                  onClick={() => onFieldChange('photo', '')}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-xs flex items-center justify-center shadow-md hover:bg-rose-600 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
