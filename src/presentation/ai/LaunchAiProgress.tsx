import React from 'react';
import { Loader2 } from 'lucide-react';
import { LaunchAiStage } from '@/types';

interface LaunchAiProgressProps {
  stage: LaunchAiStage;
  message: string;
  progress: number;
}

const STAGE_LABELS: Record<LaunchAiStage, string> = {
  naming: 'Naming & Promesa',
  mercado: 'Estudio de Mercado',
  assets: 'Assets Creativos',
  copy: 'Ad Copy',
  covers: 'Covers',
  landing: 'Landing Page'
};

export const LaunchAiProgress: React.FC<LaunchAiProgressProps> = ({
  stage,
  message,
  progress
}) => {
  return (
    <div className="bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          {message}
        </span>
        <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{progress}%</span>
      </div>
      <div className="w-full h-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-600 rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
      <span className="text-[10px] text-indigo-600/70 dark:text-indigo-400/70 font-medium">
        Etapa: {STAGE_LABELS[stage]}
      </span>
    </div>
  );
};
