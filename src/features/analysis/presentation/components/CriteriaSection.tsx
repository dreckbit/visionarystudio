import React from 'react';
import { Eye } from 'lucide-react';
import { Analysis } from '@/types';
import CustomSelect from '@/components/CustomSelect';

interface CriteriaSectionProps {
  formState: Partial<Analysis>;
  onFieldChange: <K extends keyof Analysis>(field: K, value: Analysis[K]) => void;
}

const yesNoOptions = [
  { value: 'Si', label: 'Sí' },
  { value: 'No', label: 'No' },
];

export const CriteriaSection = React.memo<CriteriaSectionProps>(function CriteriaSection({
  formState,
  onFieldChange,
}) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
      <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
        <Eye className="w-4 h-4 text-indigo-500" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Parámetros de Evaluación</h3>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Ticket</label>
            <CustomSelect
              value={formState.aov || 'Bajo'}
              onChange={val => onFieldChange('aov', val)}
              options={[
                { value: 'Bajo', label: 'Bajo (Fácil conversión)' },
                { value: 'Medio', label: 'Medio (Sugerido)' },
                { value: 'Alto', label: 'Alto (Gama Premium)' },
              ]}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿En catálogo público?</label>
            <CustomSelect
              value={(formState.catalogAvailable as string) || 'Si'}
              onChange={val => onFieldChange('catalogAvailable', val as 'Si' | 'No')}
              options={[
                { value: 'Si', label: 'Sí, disponible' },
                { value: 'No', label: 'No, exclusivo / nuevo' },
              ]}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Permite importación?</label>
            <CustomSelect
              value={(formState.canImport as string) || 'Si'}
              onChange={val => onFieldChange('canImport', val as 'Si' | 'No')}
              options={[
                { value: 'Si', label: 'Sí, factible' },
                { value: 'No', label: 'No, restricciones' },
              ]}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Satisface necesidad?</label>
            <CustomSelect
              value={(formState.satisfiesNeed as string) || 'Si'}
              onChange={val => onFieldChange('satisfiesNeed', val as 'Si' | 'No')}
              options={yesNoOptions}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Efecto WOW?</label>
            <CustomSelect
              value={(formState.wowEffect as string) || 'Si'}
              onChange={val => onFieldChange('wowEffect', val as 'Si' | 'No')}
              options={yesNoOptions}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Anuncio cautivador?</label>
            <CustomSelect
              value={(formState.captivatingAd as string) || 'No'}
              onChange={val => onFieldChange('captivatingAd', val as 'Si' | 'No')}
              options={yesNoOptions}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Alta percepción de valor?</label>
            <CustomSelect
              value={(formState.highValuePerception as string) || 'Si'}
              onChange={val => onFieldChange('highValuePerception', val as 'Si' | 'No')}
              options={yesNoOptions}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Es nicho Black?</label>
            <CustomSelect
              value={(formState.isBlackProduct as string) || 'No'}
              onChange={val => onFieldChange('isBlackProduct', val as 'Si' | 'No')}
              options={[
                { value: 'Si', label: 'Sí (Mayor censura / riesgo)' },
                { value: 'No', label: 'No (White legal seguro)' },
              ]}
              className="w-full"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Qué necesidad específica suple?</label>
          <textarea
            rows={2}
            placeholder="Define el problema real continuo que soluciona de forma directa..."
            value={formState.needFulfilled || ''}
            onChange={e => onFieldChange('needFulfilled', e.target.value)}
            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none"
          />
        </div>
      </div>
    </div>
  );
});
