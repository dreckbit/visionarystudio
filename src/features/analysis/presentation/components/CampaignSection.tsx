import React from 'react';
import { Video, Settings, Link as LinkIcon } from 'lucide-react';
import { Analysis } from '@/types';
import CustomSelect from '@/components/CustomSelect';

interface CampaignSectionProps {
  formState: Partial<Analysis>;
  stores: string[];
  collections: string[];
  actions: string[];
  developers: string[];
  onFieldChange: <K extends keyof Analysis>(field: K, value: Analysis[K]) => void;
  onManageConfig?: (key: 'stores' | 'collections' | 'actions' | 'developers') => void;
}

export const CampaignSection = React.memo<CampaignSectionProps>(function CampaignSection({
  formState,
  stores,
  collections,
  actions,
  developers,
  onFieldChange,
  onManageConfig,
}) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden pb-4">
      <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
        <Video className="w-4 h-4 text-indigo-500" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Datos de Campaña</h3>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Tienda</label>
              <button
                type="button"
                onClick={() => onManageConfig?.('stores')}
                className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                title="Gestionar tiendas disponibles"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomSelect
              value={formState.store || ''}
              onChange={val => onFieldChange('store', val)}
              placeholder="Seleccionar..."
              options={stores.map(s => ({ value: s, label: s }))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Colección</label>
              <button
                type="button"
                onClick={() => onManageConfig?.('collections')}
                className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                title="Gestionar colecciones disponibles"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomSelect
              value={formState.collection || ''}
              onChange={val => onFieldChange('collection', val)}
              placeholder="Seleccionar..."
              options={collections.map(c => ({ value: c, label: c }))}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Estado de Campaña</label>
            <CustomSelect
              value={formState.campaignStatus || 'APAGADO'}
              onChange={val => onFieldChange('campaignStatus', val)}
              options={[
                { value: 'APAGADO', label: '🔴 APAGADO' },
                { value: 'ENCENDIDO', label: '🟢 ENCENDIDO' },
              ]}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Acción (PT)</label>
              <button
                type="button"
                onClick={() => onManageConfig?.('actions')}
                className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                title="Gestionar acciones de testeo"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomSelect
              value={formState.testAction || ''}
              onChange={val => onFieldChange('testAction', val)}
              placeholder="Seleccionar..."
              options={actions.map(a => ({ value: a, label: a }))}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Enlace Video Anuncio</label>
            <div className="relative">
              <input
                type="url"
                placeholder="p. ej. https://tiktok.com/..."
                value={formState.videoLink || ''}
                onChange={e => onFieldChange('videoLink', e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
              />
              <LinkIcon className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Quién Desarrolla / Crea</label>
              <button
                type="button"
                onClick={() => onManageConfig?.('developers')}
                className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                title="Gestionar creadores disponibles"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomSelect
              value={formState.developer || ''}
              onChange={val => onFieldChange('developer', val)}
              placeholder="Seleccionar..."
              options={developers.map(d => ({ value: d, label: d }))}
              className="w-full"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Ángulo de Venta Principal</label>
          <input
            type="text"
            placeholder="ej. Olvídate de dolores de espaldas permanentes"
            value={formState.sellingAngle || ''}
            onChange={e => onFieldChange('sellingAngle', e.target.value)}
            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Nombres Campaña (CP)</label>
          <input
            type="text"
            placeholder="ej. BER_HUMIDIFICADOR_T1"
            value={formState.campaignName || ''}
            onChange={e => onFieldChange('campaignName', e.target.value)}
            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Notas adicionales</label>
          <textarea
            rows={2}
            placeholder="Apuntes, detalles del proveedor o logística..."
            value={formState.notes || ''}
            onChange={e => onFieldChange('notes', e.target.value)}
            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none"
          />
        </div>
      </div>
    </div>
  );
});
