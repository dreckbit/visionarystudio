import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { X, Sparkles, Save, RotateCcw } from 'lucide-react';
import { ProductLaunch, AiGeneratedContent, LaunchAiStage } from '@/types';
import { parseAssetSections } from '@/application/ai/resultConverters';

const STAGE_TABS: { id: LaunchAiStage; label: string }[] = [
  { id: 'naming', label: 'Naming' },
  { id: 'mercado', label: 'Mercado' },
  { id: 'assets', label: 'Assets' },
  { id: 'covers', label: 'Covers' },
  { id: 'landing', label: 'Landing' }
];

const AssetResultView: React.FC<{
  content: string;
  onChange: (value: string) => void;
}> = ({ content, onChange }) => {
  const [tab, setTab] = useState<'scene' | 'context' | 'script' | 'raw'>('scene');
  const parsed = useMemo(() => parseAssetSections(content), [content]);

  const tabs = [
    { id: 'scene' as const, label: 'Scene' },
    { id: 'context' as const, label: 'Context' },
    { id: 'script' as const, label: 'Guión' },
    { id: 'raw' as const, label: 'Raw' }
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 mb-3 shrink-0 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition whitespace-nowrap ${
              tab === t.id
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-hidden">
        {tab === 'raw' ? (
          <textarea
            value={content}
            onChange={e => onChange(e.target.value)}
            className="w-full h-full p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-800 dark:text-zinc-200 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500"
          />
        ) : (
          <div className="w-full h-full p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 overflow-y-auto">
            <pre className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-sans">
              {tab === 'scene' && (parsed.scene || 'Sin Scene en el resultado.')}
              {tab === 'context' && (parsed.sampleContext || 'Sin Sample Context en el resultado.')}
              {tab === 'script' && (parsed.script || 'Sin Guión en el resultado.')}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

interface LaunchAiModalProps {
  launch: ProductLaunch;
  initialStage: LaunchAiStage;
  onSave: (stage: LaunchAiStage, content: string) => void;
  onRegenerate: (stage: LaunchAiStage) => Promise<string>;
  onClose: () => void;
}

export const LaunchAiModal: React.FC<LaunchAiModalProps> = ({
  launch,
  initialStage,
  onSave,
  onRegenerate,
  onClose
}) => {
  const [activeStage, setActiveStage] = useState<LaunchAiStage>(initialStage);
  const [contents, setContents] = useState<AiGeneratedContent>({
    naming: launch.aiResults?.naming || '',
    mercado: launch.aiResults?.mercado || '',
    assets: launch.aiResults?.assets || '',
    covers: launch.aiResults?.covers || '',
    landing: launch.aiResults?.landing || ''
  });
  const [regenerating, setRegenerating] = useState<LaunchAiStage | null>(null);
  const [showJson, setShowJson] = useState(false);

  // Surface a small badge indicating that the unified studio is the source
  // of truth for the items displayed in the panel below this modal.
  const hasStudio = launch.studio !== undefined;

  const handleRegenerate = async (stage: LaunchAiStage) => {
    setRegenerating(stage);
    try {
      const content = await onRegenerate(stage);
      setContents(prev => ({ ...prev, [stage]: content }));
    } finally {
      setRegenerating(null);
    }
  };

  const confirmAndRegenerate = (stage: LaunchAiStage) => {
    if (
      window.confirm(
        '¿Estás seguro? Se perderán los cambios manuales y se generará nuevo contenido con IA.'
      )
    ) {
      handleRegenerate(stage);
    }
  };

  const hasContent = (stage: LaunchAiStage): boolean =>
    (contents[stage] || '').trim().length > 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="fixed inset-x-4 top-[5vh] md:top-[10vh] md:max-w-4xl mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              Resultados IA
            </h3>
            {hasStudio && (
              <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                Estudio Unificado
              </span>
            )}
            {hasStudio && (
              <button
                onClick={() => setShowJson((s) => !s)}
                className="px-2 py-0.5 text-[10px] font-bold text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                title="Mostrar el JSON del estudio"
              >
                {showJson ? 'Ocultar JSON' : 'Ver JSON'}
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showJson && hasStudio && (
          <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 max-h-80 overflow-auto">
            <pre className="text-[10px] leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-mono">
              {JSON.stringify(launch.studio, null, 2)}
            </pre>
          </div>
        )}

        <div className="flex border-b border-zinc-100 dark:border-zinc-800 shrink-0 overflow-x-auto">
          {STAGE_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveStage(tab.id)}
              className={`flex-1 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
                activeStage === tab.id
                  ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 p-4 overflow-hidden min-h-[300px]">
          {hasContent(activeStage) ? (
            activeStage === 'assets' ? (
              <AssetResultView
                content={contents[activeStage]}
                onChange={value =>
                  setContents(prev => ({ ...prev, [activeStage]: value }))
                }
              />
            ) : (
              <textarea
                value={contents[activeStage]}
                onChange={e =>
                  setContents(prev => ({ ...prev, [activeStage]: e.target.value }))
                }
                className="w-full h-full p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-800 dark:text-zinc-200 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500"
              />
            )
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 space-y-2">
              <Sparkles className="w-8 h-8 opacity-30" />
              <span className="text-xs font-medium">No hay resultados para esta etapa</span>
              <button
                onClick={() => confirmAndRegenerate(activeStage)}
                disabled={!!regenerating}
                className="text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline disabled:opacity-50"
              >
                Generar ahora
              </button>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap justify-end gap-2 shrink-0">
          <button
            onClick={() => confirmAndRegenerate(activeStage)}
            disabled={!!regenerating}
            className="px-4 py-2 text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/40 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw
              className={`w-3.5 h-3.5 ${regenerating === activeStage ? 'animate-spin' : ''}`}
            />
            Regenerar esta etapa
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
          >
            Cerrar
          </button>
          <button
            onClick={() => {
              onSave(activeStage, contents[activeStage]);
              onClose();
            }}
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition flex items-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Guardar y cerrar
          </button>
        </div>
      </motion.div>
    </>
  );
};
