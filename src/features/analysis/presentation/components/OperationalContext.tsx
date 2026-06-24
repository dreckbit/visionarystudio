import React, { useState } from 'react';
import { CheckCircle, AlertTriangle, HelpCircle } from 'lucide-react';
import { ScoreResult } from '@/utils/scoring';
import { getCategoryTheme } from '../utils/getCategoryTheme';

interface OperationalContextProps {
  scoreResult: ScoreResult;
}

export const OperationalContext = React.memo<OperationalContextProps>(function OperationalContext({
  scoreResult,
}) {
  const [isMarketplaceMessageExpanded, setIsMarketplaceMessageExpanded] = useState(false);
  const catColors = getCategoryTheme(scoreResult.category);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm space-y-4">
      <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">Contexto Operacional</span>

      <div className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed ${catColors.bg} ${catColors.border} ${catColors.text}`}>
        <CheckCircle className="w-5 h-5 shrink-0" />
        <div>
          <span className="font-extrabold block mb-1">Resultado sugerido</span>
          El veredicto final califica como <span className="font-semibold">{scoreResult.category}</span>. {scoreResult.scoreFinal >= 8 ? 'Excelente opción de lanzamiento inmediato.' : 'Comprueba cuidadosamente tus márgenes financieros.'}
        </div>
      </div>

      {scoreResult.extraMessage && (
        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-400 flex gap-3 text-xs leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <span className="font-extrabold block mb-1">Advertencia de competencia</span>
            {scoreResult.extraMessage}
          </div>
        </div>
      )}

      <div className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/45 text-xs rounded-xl overflow-hidden transition-all duration-300">
        <button
          type="button"
          onClick={() => setIsMarketplaceMessageExpanded(!isMarketplaceMessageExpanded)}
          className="w-full flex items-center justify-between p-3 text-left font-bold text-zinc-800 dark:text-zinc-200 select-none cursor-pointer focus:outline-none"
        >
          <span className="flex items-center gap-1.5 text-xs">
            <HelpCircle className="w-4 h-4 text-zinc-400 shrink-0" />
            Presencia en Marketplace
          </span>
          <span className="text-[10px] text-zinc-400 dark:text-zinc-500 underline decoration-dotted">
            {isMarketplaceMessageExpanded ? 'Ocultar' : 'Mostrar'}
          </span>
        </button>
        {isMarketplaceMessageExpanded && (
          <div className="px-3 pb-3 border-t border-zinc-150 dark:border-zinc-850 pt-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            {scoreResult.marketMessage}
          </div>
        )}
      </div>
    </div>
  );
});
