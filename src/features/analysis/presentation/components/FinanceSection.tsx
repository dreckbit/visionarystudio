import React from 'react';
import { Coins } from 'lucide-react';
import { Analysis } from '@/types';
import CustomSelect from '@/components/CustomSelect';

interface FinanceSectionProps {
  formState: Partial<Analysis>;
  suppliersInput: string;
  suppliersCount: number;
  suggestedPrice: number;
  /** Precio proveedor desde calcParams (lectura/escritura directa) */
  calcSupplierPrice: number;
  onCalcSupplierPriceChange: (value: number) => void;
  onFieldChange: <K extends keyof Analysis>(field: K, value: Analysis[K]) => void;
  onSuppliersInputChange: (value: string) => void;
}

export const FinanceSection = React.memo<FinanceSectionProps>(function FinanceSection({
  formState,
  suppliersInput,
  suppliersCount,
  suggestedPrice,
  calcSupplierPrice,
  onCalcSupplierPriceChange,
  onFieldChange,
  onSuppliersInputChange,
}) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
      <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
        <Coins className="w-4 h-4 text-indigo-500" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Precios y Competidores</h3>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio Proveedor ($)</label>
            <input
              type="number"
              value={calcSupplierPrice || ''}
              onChange={e => {
                const val = Number(e.target.value);
                onCalcSupplierPriceChange(val);
                onFieldChange('supplierPrice', val);
              }}
              placeholder="Precio unitario de compra / coste inicial"
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-rose-600 dark:text-rose-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
              Lista de Tiendas Proveedoras ({suppliersCount})
            </label>
            <input
              type="text"
              placeholder="tiendaA, tiendaB, Aliexpress, etc."
              value={suppliersInput}
              onChange={e => onSuppliersInputChange(e.target.value)}
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Cantidad Competidores</label>
            <CustomSelect
              value={formState.competitorCount || 'Menos de 2'}
              onChange={val => onFieldChange('competitorCount', val)}
              options={[
                { value: 'Menos de 2', label: 'Menos de 2' },
                { value: 'Entre 2 y 3', label: 'Entre 2 y 3' },
                { value: 'Mas de 3', label: 'Mas de 3' },
              ]}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio Competencia ($)</label>
            <input
              type="number"
              value={formState.competitorPrice || ''}
              onChange={e => onFieldChange('competitorPrice', Number(e.target.value))}
              placeholder="Precio venta promedio mercado"
              className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio de Venta Sugerido ($)</label>
            <input
              type="number"
              value={suggestedPrice || formState.suggestedPrice || ''}
              readOnly
              placeholder="Calculado automáticamente"
              className="w-full px-3.5 py-2 border border-zinc-200/50 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950/50 text-sm rounded-xl font-bold text-indigo-600 dark:text-indigo-400 cursor-not-allowed outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio de Venta Real ($)</label>
            <input
              type="number"
              value={formState.sellPrice || ''}
              onChange={e => onFieldChange('sellPrice', Number(e.target.value))}
              placeholder="Establece tu precio real definitivo"
              className={`w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold ${
                Number(formState.competitorPrice) > 0 && Number(formState.sellPrice) > Number(formState.competitorPrice)
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
});
