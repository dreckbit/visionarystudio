import React, { useEffect, useState } from 'react';
import { Analysis } from '@/types';
import { AppContainer } from '@/infrastructure/container';
import { AiProviderId, AiConfig } from '@/domain/ai/models/AiConfig';
import { useAiGeneration } from '../hooks/useAiGeneration';
import { Sparkles, Loader2, AlertCircle, X } from 'lucide-react';

interface AiGenerationPanelProps {
  container: AppContainer;
  analysis: Partial<Analysis>;
  bundlePrices?: { price2x?: number; price3x?: number };
}

export const AiGenerationPanel: React.FC<AiGenerationPanelProps> = ({
  container,
  analysis,
  bundlePrices
}) => {
  const { response, isLoading, error, generate, clear } = useAiGeneration({
    container,
    analysis,
    price2x: bundlePrices?.price2x,
    price3x: bundlePrices?.price3x
  });

  const [config, setConfig] = useState<AiConfig | null>(null);

  useEffect(() => {
    container.configRepository.load().then(setConfig);
  }, [container]);

  const handleProviderChange = (provider: AiProviderId) => {
    if (!config) return;
    const next: AiConfig = { ...config, selectedProvider: provider };
    setConfig(next);
    container.configRepository.save(next);
  };

  if (!config) return null;

  return (
    <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Generar con IA
          </h4>
        </div>
        <select
          value={config.selectedProvider}
          onChange={e => handleProviderChange(e.target.value as AiProviderId)}
          className="text-xs px-2 py-1 border border-indigo-200 dark:border-indigo-800 rounded-lg bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200"
        >
          <option value="nano-banana-pro">Nano Banana Pro</option>
          <option value="openai">OpenAI</option>
        </select>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error.message}</span>
        </div>
      )}

      {response && (
        <div className="relative">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 max-h-64 overflow-auto">
            <pre className="text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-sans">
              {response}
            </pre>
          </div>
          <button
            onClick={clear}
            className="absolute top-2 right-2 p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
          >
            <X className="w-3 h-3 text-zinc-400" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={generate}
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generando...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            Generar con {config.selectedProvider === 'nano-banana-pro' ? 'Nano Banana Pro' : 'OpenAI'}
          </>
        )}
      </button>
    </div>
  );
};
