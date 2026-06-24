import React, { useState } from 'react';
import { Lightbulb, ChevronDown, ChevronUp, Settings, X, Plus } from 'lucide-react';
import { Analysis } from '@/types';
import CustomSelect from '@/components/CustomSelect';
import { sanitizeImageUrl } from '@/utils/sanitize';

interface DevelopmentSectionProps {
  formState: Partial<Analysis>;
  offerTypes: string[];
  onFieldChange: <K extends keyof Analysis>(field: K, value: Analysis[K]) => void;
  onReferenceImagesChange: (files: FileList) => Promise<void>;
  onRemoveReferenceImage: (index: number) => void;
  onManageConfig?: (key: 'offerTypes') => void;
}

export const DevelopmentSection = React.memo<DevelopmentSectionProps>(function DevelopmentSection({
  formState,
  offerTypes,
  onFieldChange,
  onReferenceImagesChange,
  onRemoveReferenceImage,
  onManageConfig,
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isCriticalRuleExpanded, setIsCriticalRuleExpanded] = useState(false);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden text-zinc-900 dark:text-zinc-100">
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50 cursor-pointer select-none"
      >
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Desarrollo e Investigación</h3>
          <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-md font-semibold font-mono">IA Ready</span>
        </div>
        <div className="flex items-center gap-2">
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-zinc-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 space-y-4">
          <div className="bg-amber-500/5 border border-amber-500/20 text-xs rounded-xl overflow-hidden transition-all duration-300">
            <button
              type="button"
              onClick={() => setIsCriticalRuleExpanded(!isCriticalRuleExpanded)}
              className="w-full flex items-center justify-between p-3 text-left font-bold text-amber-805 dark:text-amber-205 select-none cursor-pointer focus:outline-none"
            >
              <span className="flex items-center gap-1.5 text-xs">
                ⚠️ Regla Crítica de Desarrollo: {isCriticalRuleExpanded ? '' : 'Hacer click para leer...'}
              </span>
              <span className="text-[10px] text-amber-600 dark:text-amber-400 underline decoration-dotted">
                {isCriticalRuleExpanded ? 'Ocultar' : 'Mostrar'}
              </span>
            </button>
            {isCriticalRuleExpanded && (
              <div className="px-3 pb-3 border-t border-amber-550/10 pt-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                Evita iniciar la fase de producción o publicidad de este producto sin antes haber entablado comunicación con el proveedor. Almacenar esta ficha previene que pierdas tiempo volviendo a investigar información que ya habías analizado en Mercado Libre o Amazon.
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Producto de Referencia (Nombre / Link de Amazon / Marketplace)</label>
            <input
              type="text"
              placeholder="Ej: Organizador de cocina de acero inoxidable recubierto - Amazon"
              value={formState.devReferenceName || ''}
              onChange={e => onFieldChange('devReferenceName', e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Descripción e Información de control recopilada</label>
            <textarea
              rows={3}
              placeholder="Pega las especificaciones técnicas, características más vendidas o descripciones que encuentres en otras tiendas..."
              value={formState.devDescription || ''}
              onChange={e => onFieldChange('devDescription', e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none text-zinc-800 dark:text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Opiniones y Reviews del público objetivo (Dolores / Elogios)</label>
            <textarea
              rows={3}
              placeholder="Pega las opiniones más comunes de compradores, dolores críticos del cliente, o malas experiencias que sirvan para tus ángulos..."
              value={formState.devReviews || ''}
              onChange={e => onFieldChange('devReviews', e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none text-zinc-800 dark:text-zinc-200"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Tipo de Oferta</label>
              <button
                type="button"
                onClick={() => onManageConfig?.('offerTypes')}
                className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                title="Gestionar tipos de oferta disponibles"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomSelect
              value={formState.offerType || ''}
              onChange={val => onFieldChange('offerType', val)}
              placeholder="Seleccioná una estrategia de oferta..."
              options={offerTypes.map(o => ({ value: o, label: o }))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Detalles de la Oferta (parámetros)</label>
            <textarea
              rows={3}
              placeholder="Ej: Combo de 2 unidades del mismo producto. Precio: 1x $60.000 / 2x $90.000. Ahorro: $30.000."
              value={formState.offerDetails || ''}
              onChange={e => onFieldChange('offerDetails', e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none text-zinc-800 dark:text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Imágenes de Referencia (máximo 4)</label>
            <div className="grid grid-cols-8 gap-2">
              {(formState.referenceImages || []).map((img, idx) => (
                <div key={idx} className="relative group">
                  <div className="aspect-square rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden">
                    <img src={sanitizeImageUrl(img)} alt={`Referencia ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveReferenceImage(idx)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-xs flex items-center justify-center shadow-md hover:bg-rose-600 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {(formState.referenceImages || []).length < 4 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-zinc-250 dark:border-zinc-805 hover:border-indigo-500 dark:hover:border-indigo-500 hover:bg-indigo-50/5 dark:hover:bg-indigo-950/10 flex flex-col items-center justify-center cursor-pointer transition-all">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={e => {
                      if (e.target.files) onReferenceImagesChange(e.target.files);
                      if (e.target) e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <Plus className="w-5 h-5 text-zinc-400 dark:text-zinc-500 mb-1" />
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold">Agregar</span>
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Recursos Gráficos (Links separados por saltos de línea)</label>
              <textarea
                rows={3}
                placeholder="Ej: https://canva.com/...\nhttps://drive.google.com/..."
                value={formState.devGraphicResources || ''}
                onChange={e => onFieldChange('devGraphicResources', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-zinc-800 dark:text-zinc-200 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Recursos de Video (Links separados por saltos de línea)</label>
              <textarea
                rows={3}
                placeholder="Ej: https://tiktok.com/...\nhttps://youtube.com/..."
                value={formState.devVideoResources || ''}
                onChange={e => onFieldChange('devVideoResources', e.target.value)}
                className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-zinc-800 dark:text-zinc-200 font-mono text-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
