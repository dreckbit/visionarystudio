import React from 'react';
import { CalcResults } from '@/types';
import { formatCurrency } from '@/utils/calculator';

interface PriceSummaryProps {
  supplierPrice: number | undefined;
  sellPrice: number | undefined;
  competitorPrice: number | undefined;
  suggestedPrice: number | undefined;
}

export const PriceSummary = React.memo<PriceSummaryProps>(function PriceSummary({
  supplierPrice,
  sellPrice,
  competitorPrice,
  suggestedPrice,
}) {
  const numericSupplier = Number(supplierPrice) || 0;
  const numericSell = Number(sellPrice) || 0;
  const numericCompetitor = Number(competitorPrice) || 0;
  const numericSuggested = Number(suggestedPrice) || 0;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm space-y-3.5">
      <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">Resumen de Precios</span>

      <div className="space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex justify-between py-1 px-1 border-b border-zinc-100/30 dark:border-zinc-800 last:border-0">
          <span>Precio Costo Proveedor</span>
          <span className="font-extrabold text-rose-500 dark:text-rose-400 text-sm">
            {numericSupplier ? formatCurrency(numericSupplier, 'Colombia') : '—'}
          </span>
        </div>

        <div className="flex justify-between py-1 bg-indigo-50/20 dark:bg-indigo-950/10 px-2 rounded-lg border border-indigo-100/30 dark:border-indigo-900/30 font-semibold text-indigo-700 dark:text-indigo-400">
          <span>Precio Venta Sugerido (15% UT)</span>
          <span className="font-black text-sm">
            {numericSuggested ? formatCurrency(numericSuggested, 'Colombia') : '—'}
          </span>
        </div>

        <div className="flex justify-between py-1 px-1 border-b border-zinc-100/30 dark:border-zinc-800 last:border-0">
          <span>Precio de Venta Real fijado</span>
          <span className={`font-extrabold text-sm ${
            numericCompetitor > 0 && numericSell > numericCompetitor
              ? 'text-rose-500 dark:text-rose-400'
              : 'text-emerald-500 dark:text-emerald-400'
          }`}>
            {numericSell ? formatCurrency(numericSell, 'Colombia') : '—'}
          </span>
        </div>

        <div className="flex justify-between py-1 px-1 border-b border-zinc-100/30 dark:border-zinc-800 last:border-0">
          <span>Precio Competencia mercado</span>
          <span className="font-bold text-zinc-800 dark:text-zinc-200">
            {numericCompetitor ? formatCurrency(numericCompetitor, 'Colombia') : '—'}
          </span>
        </div>

        {numericSell && numericSupplier ? (
          <div className="flex justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold px-1">
            <span>Utilidad Estimada</span>
            <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
              {formatCurrency(numericSell - numericSupplier, 'Colombia')} ({((numericSell - numericSupplier) / numericSell * 100).toFixed(1)}%)
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
});
