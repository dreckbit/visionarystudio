import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { X, Sparkles, Save, RotateCcw, ChevronRight } from 'lucide-react';
import {
  ProductLaunch,
  AiGeneratedContent,
  LaunchAiStage,
  LaunchStageItem,
} from '@/types';
import {
  parseAssetSections,
  assetsResultToItems,
  coversResultToItems,
  landingResultToItems,
} from '@/application/ai/resultConverters';

type ModalSelection =
  | { kind: 'naming' }
  | { kind: 'mercado' }
  | { kind: 'assets'; itemId: string }
  | { kind: 'covers'; itemId: string }
  | { kind: 'landing'; itemId: string };

interface LaunchAiModalProps {
  launch: ProductLaunch;
  initialStage: LaunchAiStage;
  onSave: (stage: LaunchAiStage, content: string) => void;
  onRegenerate: (stage: LaunchAiStage) => Promise<string>;
  onClose: () => void;
}

const SIDEBAR_SECTIONS: {
  kind: LaunchAiStage;
  label: string;
  hasDropdown: boolean;
}[] = [
  { kind: 'mercado', label: 'Mercado', hasDropdown: false },
  { kind: 'naming', label: 'Naming', hasDropdown: false },
  { kind: 'assets', label: 'Assets', hasDropdown: true },
  { kind: 'covers', label: 'Covers', hasDropdown: true },
  { kind: 'landing', label: 'Landing', hasDropdown: true },
];

function normalizeMatch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .trim();
}

function getInitialSelection(
  launch: ProductLaunch,
  initialStage: LaunchAiStage,
  contents: AiGeneratedContent
): ModalSelection {
  if (initialStage === 'mercado') return { kind: 'mercado' };
  if (initialStage === 'assets') {
    const items = assetsResultToItems(contents.assets);
    if (items[0]) return { kind: 'assets', itemId: items[0].id };
  }
  if (initialStage === 'covers') {
    const items = coversResultToItems(contents.covers);
    if (items[0]) return { kind: 'covers', itemId: items[0].id };
  }
  if (initialStage === 'landing') {
    const items = landingResultToItems(contents.landing);
    if (items[0]) return { kind: 'landing', itemId: items[0].id };
  }
  return { kind: 'naming' };
}

function getStageItems(
  launch: ProductLaunch
): Record<LaunchAiStage, LaunchStageItem[]> {
  const map: Record<LaunchAiStage, LaunchStageItem[]> = {
    naming: [],
    mercado: [],
    assets: [],
    covers: [],
    landing: [],
  };
  for (const stage of launch.stages || []) {
    if (stage.type in map) {
      map[stage.type as LaunchAiStage] = stage.items;
    }
  }
  return map;
}

function buildStageContent(items: LaunchStageItem[]): string {
  return items.map(i => i.aiContent || i.description).join('\n\n---\n\n');
}

function getInitialContents(launch: ProductLaunch): AiGeneratedContent {
  const stageItems = getStageItems(launch);
  return {
    naming: launch.aiResults?.naming || '',
    mercado: stageItems.mercado[0]?.aiContent || launch.aiResults?.mercado || '',
    assets: buildStageContent(stageItems.assets) || launch.aiResults?.assets || '',
    covers: buildStageContent(stageItems.covers) || launch.aiResults?.covers || '',
    landing: buildStageContent(stageItems.landing) || launch.aiResults?.landing || '',
  };
}

function findStageItemByDescription(
  items: LaunchStageItem[],
  description: string
): LaunchStageItem | undefined {
  const target = normalizeMatch(description);
  return items.find(item => normalizeMatch(item.description) === target);
}

function findStageItemsByDescription(
  items: LaunchStageItem[],
  description: string
): LaunchStageItem[] {
  const target = normalizeMatch(description);
  return items.filter(item => normalizeMatch(item.description) === target);
}

function parseCoverHeadline(content: string): string {
  const match = content.match(/\*\*Titular sugerido:\*\*\s*(.+)$/m);
  return match?.[1]?.trim() ?? '';
}

function parseCoverEnPrompt(content: string): string {
  const bilingualMatch = content.match(
    /\*\*Prompt para generar la imagen \(EN\):\*\*\s*\n?([\s\S]*?)(?=\n\*\*|\n---|\n\n## |\n\n### |$)/i
  );
  if (bilingualMatch?.[1]?.trim()) return bilingualMatch[1].trim();

  const legacyMatch = content.match(
    /\*\*Prompt para generar la imagen:\*\*\s*\n?([\s\S]*?)(?=\n\*\*|\n---|\n\n## |\n\n### |$)/i
  );
  return legacyMatch?.[1]?.trim() ?? '';
}

function stripSectionHeader(content: string): string {
  return content.replace(/^###\s+.*\n?/, '').trim();
}

const NamingView: React.FC<{ launch: ProductLaunch }> = ({ launch }) => {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
        Naming & Promesa
      </h2>
      <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-900 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Nombre elegido
          </span>
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            {launch.chosenName || 'Sin nombre definido'}
          </p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Promesa
          </span>
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            {launch.chosenPromise || 'Sin promesa definida'}
          </p>
        </div>
      </div>
    </div>
  );
};

const MercadoView: React.FC<{ content: string }> = ({ content }) => {
  if (!content.trim()) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 space-y-2">
        <Sparkles className="w-8 h-8 opacity-30" />
        <span className="text-xs font-medium">
          No hay resultados para esta etapa
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
        Estudio de Mercado
      </h2>
      <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950">
        <pre className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-sans">
          {content}
        </pre>
      </div>
    </div>
  );
};

const AssetItemView: React.FC<{ item: LaunchStageItem }> = ({ item }) => {
  const [tab, setTab] = useState<'scene' | 'context' | 'script' | 'raw'>('scene');
  const parsed = useMemo(
    () => parseAssetSections(item.aiContent || ''),
    [item.aiContent]
  );

  const tabs = [
    { id: 'scene' as const, label: 'Scene' },
    { id: 'context' as const, label: 'Sample Context' },
    { id: 'script' as const, label: 'Guión' },
    { id: 'raw' as const, label: 'Raw' },
  ];

  return (
    <div className="space-y-4 h-full flex flex-col">
      <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
        {item.description}
      </h2>
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 shrink-0 overflow-x-auto">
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
      <div className="flex-1 min-h-0">
        <div className="w-full h-full p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 overflow-y-auto">
          <pre className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-sans">
            {tab === 'raw' && (item.aiContent || 'Sin contenido.')}
            {tab === 'scene' && (parsed.scene || 'Sin Scene en el resultado.')}
            {tab === 'context' &&
              (parsed.sampleContext || 'Sin Sample Context en el resultado.')}
            {tab === 'script' && (parsed.script || 'Sin Guión en el resultado.')}
          </pre>
        </div>
      </div>
    </div>
  );
};

const CoverItemView: React.FC<{ item: LaunchStageItem }> = ({ item }) => {
  const headline = parseCoverHeadline(item.aiContent || '');
  const enPrompt = parseCoverEnPrompt(item.aiContent || '');

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
        {item.description}
      </h2>
      <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-900 space-y-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Titular (ES)
          </span>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {headline || 'Sin titular'}
          </p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Prompt de imagen (EN)
          </span>
          <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
            {enPrompt || 'Sin prompt'}
          </p>
        </div>
        {item.imageUrl && (
          <div className="pt-2">
            <img
              src={item.imageUrl}
              alt={item.description}
              className="max-w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        )}
      </div>
    </div>
  );
};

const LandingItemView: React.FC<{
  item: LaunchStageItem;
  stageItems: LaunchStageItem[];
}> = ({ item, stageItems }) => {
  const relatedItems = findStageItemsByDescription(stageItems, item.description);
  const images = relatedItems
    .map(i => i.imageUrl)
    .filter((url): url is string => Boolean(url));

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
        {item.description}
      </h2>
      <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950">
        <pre className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-sans">
          {stripSectionHeader(item.aiContent || '') || 'Sin contenido.'}
        </pre>
      </div>
      {images.length > 0 && (
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Imágenes
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {images.map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`${item.description} ${idx + 1}`}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const LaunchAiModal: React.FC<LaunchAiModalProps> = ({
  launch,
  initialStage,
  onSave,
  onRegenerate,
  onClose,
}) => {
  const initialContents = useMemo(() => getInitialContents(launch), [launch]);

  const [contents, setContents] = useState<AiGeneratedContent>(initialContents);
  const [selection, setSelection] = useState<ModalSelection>(() =>
    getInitialSelection(launch, initialStage, initialContents)
  );
  const [openDropdowns, setOpenDropdowns] = useState<Set<LaunchAiStage>>(() => {
    const set = new Set<LaunchAiStage>();
    if (selection.kind !== 'naming' && selection.kind !== 'mercado') {
      set.add(selection.kind);
    }
    return set;
  });
  const [regenerating, setRegenerating] = useState<LaunchAiStage | null>(null);
  const [regenerated, setRegenerated] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const hasStudio = launch.studio !== undefined;
  const stageItems = useMemo(() => getStageItems(launch), [launch]);

  const assetItems = useMemo(
    () => assetsResultToItems(contents.assets),
    [contents.assets]
  );
  const coverItems = useMemo(
    () => coversResultToItems(contents.covers),
    [contents.covers]
  );
  const landingItems = useMemo(
    () => landingResultToItems(contents.landing),
    [contents.landing]
  );

  const dropdownItems: Record<'assets' | 'covers' | 'landing', LaunchStageItem[]> = {
    assets: assetItems,
    covers: coverItems,
    landing: landingItems,
  };

  const toggleDropdown = (kind: LaunchAiStage) => {
    if (kind !== 'assets' && kind !== 'covers' && kind !== 'landing') return;
    setOpenDropdowns(prev => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  };

  const handleRegenerate = async (stage: LaunchAiStage) => {
    if (
      !window.confirm(
        '¿Estás seguro? Se perderán los cambios manuales y se generará nuevo contenido con IA.'
      )
    ) {
      return;
    }
    setRegenerating(stage);
    try {
      const content = await onRegenerate(stage);
      setContents(prev => ({ ...prev, [stage]: content }));
      setRegenerated(true);
    } finally {
      setRegenerating(null);
    }
  };

  const handleSaveAndClose = () => {
    onSave(selection.kind, contents[selection.kind]);
    onClose();
  };

  const renderRightPanel = () => {
    switch (selection.kind) {
      case 'naming':
        return <NamingView launch={launch} />;
      case 'mercado':
        return <MercadoView content={contents.mercado} />;
      case 'assets': {
        const item = assetItems.find(i => i.id === selection.itemId);
        if (!item) return null;
        return <AssetItemView key={item.id} item={item} />;
      }
      case 'covers': {
        const item = coverItems.find(i => i.id === selection.itemId);
        if (!item) return null;
        const stageItem = findStageItemByDescription(
          stageItems.covers,
          item.description
        );
        return (
          <CoverItemView
            item={{ ...item, imageUrl: stageItem?.imageUrl || item.imageUrl }}
          />
        );
      }
      case 'landing': {
        const item = landingItems.find(i => i.id === selection.itemId);
        if (!item) return null;
        return <LandingItemView item={item} stageItems={stageItems.landing} />;
      }
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 pointer-events-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-6xl h-[92vh] max-h-[92vh] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
        >
          <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Resultados IA
              </h2>
              {hasStudio && (
                <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  Estudio Unificado
                </span>
              )}
              {hasStudio && (
                <button
                  onClick={() => setShowJson(s => !s)}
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

          <div className="flex flex-1 overflow-hidden">
            <aside className="w-60 shrink-0 bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col">
              <nav className="flex-1 overflow-y-auto p-2 space-y-1">
                {SIDEBAR_SECTIONS.map(section => {
                  const isDropdownOpen =
                    section.hasDropdown && openDropdowns.has(section.kind);
                  const isActive =
                    !section.hasDropdown && selection.kind === section.kind;
                  const items = section.hasDropdown
                    ? dropdownItems[section.kind as 'assets' | 'covers' | 'landing']
                    : [];

                  return (
                    <div key={section.kind}>
                      <button
                        onClick={() => {
                          if (section.hasDropdown) {
                            toggleDropdown(section.kind);
                          } else {
                            setSelection({ kind: section.kind });
                          }
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold transition border-l-2 cursor-pointer ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                            : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-transparent'
                        }`}
                      >
                        <span>{section.label}</span>
                        {section.hasDropdown && (
                          <ChevronRight
                            className={`w-3.5 h-3.5 transition-transform ${
                              isDropdownOpen ? 'rotate-90' : ''
                            }`}
                          />
                        )}
                      </button>
                      {section.hasDropdown && isDropdownOpen && (
                        <div className="ml-2 mt-1 space-y-0.5">
                          {items.length === 0 && (
                            <div className="px-3 py-2 text-[10px] text-zinc-400 dark:text-zinc-500">
                              Sin resultados
                            </div>
                          )}
                          {items.map(item => {
                            const isChildActive =
                              selection.kind === section.kind &&
                              selection.itemId === item.id;
                            return (
                              <button
                                key={item.id}
                                onClick={() =>
                                  setSelection({
                                    kind: section.kind,
                                    itemId: item.id,
                                  })
                                }
                                className={`w-full text-left px-3 py-2 rounded-lg text-[11px] transition border-l-2 cursor-pointer ${
                                  isChildActive
                                    ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-transparent'
                                }`}
                              >
                                {item.description}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </aside>

            <main className="flex-1 bg-white dark:bg-zinc-950 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 min-h-0">
                {renderRightPanel()}
              </div>
              <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap justify-end gap-2 shrink-0">
                <button
                  onClick={() => handleRegenerate(selection.kind)}
                  disabled={!!regenerating}
                  className="px-4 py-2 text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/40 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw
                    className={`w-3.5 h-3.5 ${
                      regenerating === selection.kind ? 'animate-spin' : ''
                    }`}
                  />
                  Regenerar esta etapa
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  Cerrar
                </button>
                {regenerated && (
                  <button
                    onClick={handleSaveAndClose}
                    className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition flex items-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Guardar y cerrar
                  </button>
                )}
              </div>
            </main>
          </div>
        </motion.div>
      </div>
    </>
  );
};
