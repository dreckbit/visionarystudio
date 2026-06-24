import React from 'react';
import { ScoreResult } from '@/utils/scoring';
import { sanitizeImageUrl } from '@/utils/sanitize';
import { getCategoryTheme } from '../utils/getCategoryTheme';

interface ScoreDisplayProps {
  productName: string;
  photo: string | undefined;
  scoreResult: ScoreResult;
}

export const ScoreDisplay = React.memo<ScoreDisplayProps>(function ScoreDisplay({
  productName,
  photo,
  scoreResult,
}) {
  const catColors = getCategoryTheme(scoreResult.category);

  return (
    <div className="bg-transparent border border-zinc-200 dark:border-zinc-805/85 rounded-3xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#6366f1 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

      <span className="text-[10px] uppercase tracking-widest font-extrabold text-zinc-400 dark:text-zinc-500 mb-4 z-10">Puntuación de Rendimiento</span>

      <div className="relative mb-4 flex items-center justify-center z-10">
        <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 128 128">
          <circle
            cx="64"
            cy="64"
            r="56"
            stroke="currentColor"
            strokeWidth="6"
            fill="transparent"
            className="text-zinc-100 dark:text-zinc-800"
          />
          <circle
            cx="64"
            cy="64"
            r="56"
            stroke={catColors.accentHex}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 56}
            strokeDashoffset={2 * Math.PI * 56 * (1 - Math.max(0, Math.min(10, scoreResult.scoreFinal)) / 10)}
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center p-2 rounded-full overflow-hidden bg-transparent">
          {sanitizeImageUrl(photo) ? (
            <div className="w-[104px] h-[104px] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-850 bg-transparent">
              <img src={sanitizeImageUrl(photo)} alt="Target" className="w-full h-full object-cover rounded-full" />
            </div>
          ) : (
            <div className="flex flex-col items-center text-zinc-400 dark:text-zinc-500 bg-transparent">
              <span className="text-3xl font-black">{scoreResult.scoreFinal}</span>
              <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mt-0.5">Puntos</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-1.5 w-full mt-2">
        <div className={`inline-block px-4 py-1 rounded-full text-xs font-bold leading-tight uppercase tracking-wider ${catColors.badge}`}>
          {scoreResult.category}
        </div>
        <h4 className="text-sm font-bold mt-2">
          {productName || <span className="text-zinc-400/80 italic font-normal">Sin nombre de producto</span>}
        </h4>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Criterio Base: {scoreResult.scoreBase} pts | Penalización Competencia: {scoreResult.pricePenalty}
        </p>
      </div>
    </div>
  );
});
