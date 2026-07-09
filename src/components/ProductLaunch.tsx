import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Rocket,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Check,
  Circle,
  Clock,
  DollarSign,
  Pencil,
  Lock,
  Play,
  Pause,
  XCircle,
  Flag,
  Calendar,
  FileText,
  MessageSquare,
  Plus,
  Settings,
  Trash2,
  AlertTriangle,
  GripVertical,
  Undo2,
  Sparkles,
  Eye,
  RotateCcw,
  Loader2,
  Image,
  ClipboardEdit,
  Coins,
  Copy,
  CheckCircle2
} from 'lucide-react';
import {
  ProductLaunch,
  LaunchStage,
  LaunchStageItem,
  LaunchStatus,
  LaunchStageType,
  LAUNCH_STAGES,
  LaunchLogEntry,
  Country,
  Analysis,
  LaunchAiStage,
  AiGeneratedContent,
  AssetCostType,
  NamingOption,
  GeneratedCoverSpec,
  MarketInsight
} from '../types';
import { saveLaunch, deleteLaunch, getNextLaunchId } from '../db';
import CustomSelect from './CustomSelect';

import { AppContainer } from '@/infrastructure/container';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiConfig, AiImageProviderId, AiProviderId } from '@/domain/ai/models/AiConfig';
import { LaunchAiService } from '@/application/ai/LaunchAiService';
import { LaunchAiModal } from '@/presentation/ai/LaunchAiModal';
import { LaunchAiProgress } from '@/presentation/ai/LaunchAiProgress';
import {
  marketResultToItems,
  assetsResultToItems,
  coversResultToItems,
  landingResultToItems,
  namingResultToItems,
  copyResultToItems,
  mergeAiItems,
  normalizeTitle,
  parseMarketInsight,
  applyStudioToLaunch,
  applyStudioPatch,
} from '@/application/ai/resultConverters';
import { migrateLegacyAiResults, loadLaunchesWithMigration } from '@/application/ai/studioMigration';
import ImageGenerationModal from '@/presentation/ai-image/components/ImageGenerationModal';
import { COMPOSITION_STYLE_OPTIONS } from '@/presentation/ai-image/components/ImageGenerationModal';
import { ImageGenerationService } from '@/application/ai-image/ImageGenerationService';
import { buildTextProviderOptions, buildImageProviderOptions } from './ProductLaunch.selectors';
import { isTextProviderConfigured } from '@/domain/ai/models/AiProviderRegistry';

/* ═══════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════ */

function calculateRows(text: string, min: number, max: number): number {
  const lines = text.split('\n').length;
  const wrapped = Math.ceil(text.length / 100);
  return Math.max(min, Math.min(max, Math.max(lines, wrapped)));
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

function nowISO(): string {
  return new Date().toISOString();
}

function formatDuration(fromISO: string, toISO: string): string {
  const from = new Date(fromISO).getTime();
  const to = new Date(toISO).getTime();
  const diffMs = to - from;
  if (diffMs < 0) return '';
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days >= 1) return `${days} día${days !== 1 ? 's' : ''}`;
  if (hours >= 1) return `${hours} hora${hours !== 1 ? 's' : ''}`;
  return 'menos de 1 hora';
}

const CHECKLIST_ITEM_DESCRIPTIONS = ['Voz en off grabada', 'Música seleccionada'];

function createDefaultStages(assignee: string): LaunchStage[] {
  return LAUNCH_STAGES.map(stageDef => ({
    id: `stage-${stageDef.type}`,
    type: stageDef.type,
    name: stageDef.name,
    order: stageDef.order,
    items: stageDef.defaultItems.map((item, i) => ({
      id: `item-${stageDef.type}-${i}`,
      description: item,
      completed: false,
      itemType: stageDef.type === 'assets' && CHECKLIST_ITEM_DESCRIPTIONS.includes(item)
        ? 'checklist'
        : undefined
    })),
    completed: false,
    assignee: stageDef.order === 0 ? assignee : undefined
  }));
}

const AI_STAGE_TYPES: LaunchAiStage[] = ['naming', 'mercado', 'assets', 'copy', 'covers', 'landing'];

const STAGE_LABELS: Record<LaunchAiStage, string> = {
  naming: 'Naming & Promesa',
  mercado: 'Estudio de Mercado',
  assets: 'Assets Creativos',
  copy: 'Ad Copy',
  covers: 'Covers',
  landing: 'Landing Page'
};

function isAiStage(type: LaunchStageType): type is LaunchAiStage {
  return AI_STAGE_TYPES.includes(type as LaunchAiStage);
}

function isImageStage(type: LaunchStageType): boolean {
  return type === 'covers' || type === 'landing';
}

function resultToItems(stage: LaunchAiStage, content: string): LaunchStageItem[] {
  switch (stage) {
    case 'naming':
      return namingResultToItems(content);
    case 'mercado':
      return marketResultToItems(content);
    case 'assets':
      return assetsResultToItems(content);
    case 'copy':
      return copyResultToItems(content);
    case 'covers':
      return coversResultToItems(content);
    case 'landing':
      return landingResultToItems(content);
    default:
      return [];
  }
}

function applyAiResultToStage(
  launch: ProductLaunch,
  stage: LaunchAiStage,
  content: string
): ProductLaunch {
  const generated = resultToItems(stage, content);
  const newStages = launch.stages.map(s => {
    if (s.type !== stage) return s;
    // Naming is a special stage: every generation produces a fresh set of
    // options that should replace the previous ones (including a previous
    // accepted name/promise).
    const items = stage === 'naming'
      ? generated
      : mergeAiItems(s.items, generated, { stage });
    return { ...s, items };
  });

  const updates: Partial<ProductLaunch> = {
    stages: newStages,
    totalCost: calcTotalCost(newStages)
  };

  if (stage === 'mercado') {
    updates.marketInsight = parseMarketInsight(content);
  }

  return { ...launch, ...updates };
}

function applySingleAiResultToStage(
  launch: ProductLaunch,
  stage: LaunchAiStage,
  content: string,
  itemId: string
): ProductLaunch {
  const generated = resultToItems(stage, content);
  const newStages = launch.stages.map(s =>
    s.type !== stage
      ? s
      : { ...s, items: mergeAiItems(s.items, generated, { stage, targetItemId: itemId }) }
  );

  const updates: Partial<ProductLaunch> = {
    stages: newStages,
    totalCost: calcTotalCost(newStages)
  };

  if (stage === 'mercado') {
    updates.marketInsight = parseMarketInsight(content);
  }

  return { ...launch, ...updates };
}

function calcStageProgress(stage: LaunchStage): number {
  if (stage.items.length === 0) return 0;
  const done = stage.items.filter(i => i.completed).length;
  return Math.round((done / stage.items.length) * 100);
}

function calcTotalProgress(stages: LaunchStage[]): number {
  const total = stages.reduce((acc, s) => acc + s.items.length, 0);
  if (total === 0) return 0;
  const done = stages.reduce((acc, s) => acc + s.items.filter(i => i.completed).length, 0);
  return Math.round((done / total) * 100);
}

function calcTotalCost(stages: LaunchStage[]): number {
  return stages.reduce((sum, s) =>
    sum + s.items.reduce((itemSum, i) => itemSum + (i.cost || 0), 0), 0);
}

function isStageBlocked(launch: ProductLaunch, stage: LaunchStage): boolean {
  const stages = launch.stages;

  // The AI pipeline is sequential: mercado -> naming -> assets -> copy -> covers -> landing.
  // A stage is blocked when any previous AI stage is not completed.
  if (stage.type === 'mercado') return false;
  if (stage.type === 'naming') {
    const mercado = stages.find(s => s.type === 'mercado');
    return !mercado?.completed;
  }
  if (stage.type === 'assets') {
    const naming = stages.find(s => s.type === 'naming');
    return !naming?.completed;
  }
  if (stage.type === 'copy') {
    const assets = stages.find(s => s.type === 'assets');
    return !assets?.completed;
  }
  if (stage.type === 'covers') {
    const copy = stages.find(s => s.type === 'copy');
    return !copy?.completed;
  }
  if (stage.type === 'landing') {
    const covers = stages.find(s => s.type === 'covers');
    return !covers?.completed;
  }

  // Non-AI stages keep the original order-based rule.
  if (stage.order === 0) return false;
  return stages.some(s => s.order < stage.order && !s.completed);
}

function marketInsightToContent(insight: MarketInsight, productName: string): string {
  return [
    '### 🕵️‍♂️ REPORTE DE INTELIGENCIA DE MERCADO',
    `**Producto:** ${productName}`,
    '',
    '#### 🧠 1. DETECCIÓN DE LA DEMANDA',
    `- **El Dolor:** ${insight.painPoint || ''}`,
    `- **La Solución Real:** ${insight.dreamOutcome || ''}`,
    '---',
    '#### 👤 2. BUYER PERSONA',
    `- **Avatar:** ${insight.buyerAvatar || ''}`,
    `- **Estrato:** ${insight.buyerStrata || ''}`,
    `- **Jerga:** ${insight.localSlang || ''}`,
    `- **Miedos:** ${insight.fears || ''}`,
    `- **Objeciones:** ${insight.objections || ''}`,
    '---',
    '#### 🎯 3. VEREDICTO',
    `- **Estado:** ${insight.verdict || ''}`,
    `- **Ángulo (marketAngle):** ${insight.marketAngle || insight.sellingAngle || ''}`,
  ].join('\n');
}

/**
 * Lightweight markdown → HTML renderer for the market-study view.
 * Only supports the subset used by the mercado prompt: headers, bold,
 * lists, horizontal rules and paragraphs. HTML metacharacters are escaped
 * before rendering so the output is safe to inject as innerHTML.
 */
function markdownToHtml(markdown: string): string {
  const lines = markdown.split('\n');
  const out: string[] = [];
  let inList = false;

  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const inline = (s: string) =>
    escape(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  for (let raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;

    if (/^---+$/.test(line.trim())) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push('<hr class="my-2 border-zinc-200 dark:border-zinc-700" />');
      continue;
    }

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<h3 class="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 mt-3 mb-1">${inline(h3[1])}</h3>`);
      continue;
    }

    const h4 = line.match(/^####\s+(.+)$/);
    if (h4) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<h4 class="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mt-2 mb-0.5">${inline(h4[1])}</h4>`);
      continue;
    }

    const li = line.match(/^-\s+(.+)$/);
    if (li) {
      if (!inList) {
        out.push('<ul class="list-disc pl-4 space-y-0.5">');
        inList = true;
      }
      out.push(`<li class="text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300">${inline(li[1])}</li>`);
      continue;
    }

    if (inList) {
      out.push('</ul>');
      inList = false;
    }
    out.push(`<p class="text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300">${inline(line)}</p>`);
  }

  if (inList) out.push('</ul>');
  return out.join('\n');
}

function namingOptionsToItems(options: NamingOption[]): LaunchStageItem[] {
  return options.map((opt, i) => ({
    id: generateId(),
    description: `${opt.name} - ${opt.promise}`,
    completed: false,
    source: 'ai' as const,
    aiContent: `${i + 1}. ${opt.name} - ${opt.promise}\n${opt.rationale || ''}`.trim()
  }));
}

function coversToItems(covers: GeneratedCoverSpec[]): LaunchStageItem[] {
  return covers.map(cover => {
    const content = [
      `### 🖼️ Cover - ${cover.angle}`,
      '',
      `**Gatillo elegido:** ${cover.trigger}`,
      `**Estilo de composición:** ${cover.composition}`,
      `**Titular sugerido:** ${cover.headline}`,
      '',
      '**Prompt para generar la imagen (ES):**',
      cover.imagePrompt,
      '',
      '**Prompt para generar la imagen (EN):**',
      cover.imagePromptEn,
    ].join('\n');
    return {
      id: generateId(),
      description: cover.angle,
      completed: false,
      source: 'ai' as const,
      aiContent: content,
      imagePrompt: cover.imagePrompt,
      imagePromptEn: cover.imagePromptEn,
    };
  });
}

function applyMarketInsightToLaunch(launch: ProductLaunch, insight: MarketInsight): ProductLaunch {
  const content = marketInsightToContent(insight, launch.productName);
  const generated = marketResultToItems(content);
  const newStages = launch.stages.map(stage => {
    if (stage.type !== 'mercado') return stage;
    const merged = mergeAiItems(stage.items, generated, { stage: 'mercado' });
    return {
      ...stage,
      items: merged.map((item, idx) =>
        idx === 0 ? { ...item, completed: true } : item
      ),
      completed: true
    };
  });
  return {
    ...launch,
    stages: newStages,
    marketInsight: insight,
    totalCost: calcTotalCost(newStages)
  };
}

function applyNamingOptionsToLaunch(launch: ProductLaunch, options: NamingOption[]): ProductLaunch {
  const newStages = launch.stages.map(stage => {
    if (stage.type !== 'naming') return stage;
    return { ...stage, items: namingOptionsToItems(options), completed: false };
  });
  return { ...launch, stages: newStages, totalCost: calcTotalCost(newStages) };
}

function applyAssetsToLaunch(launch: ProductLaunch, items: LaunchStageItem[]): ProductLaunch {
  const newStages = launch.stages.map(stage => {
    if (stage.type !== 'assets') return stage;
    return { ...stage, items: mergeAiItems(stage.items, items, { stage: 'assets' }) };
  });
  return { ...launch, stages: newStages, totalCost: calcTotalCost(newStages) };
}

function applyCopyToLaunch(launch: ProductLaunch, items: LaunchStageItem[]): ProductLaunch {
  const newStages = launch.stages.map(stage => {
    if (stage.type !== 'copy') return stage;
    return { ...stage, items: mergeAiItems(stage.items, items, { stage: 'copy' }) };
  });
  return { ...launch, stages: newStages, totalCost: calcTotalCost(newStages) };
}

function applyLandingToLaunch(launch: ProductLaunch, items: LaunchStageItem[]): ProductLaunch {
  const newStages = launch.stages.map(stage => {
    if (stage.type !== 'landing') return stage;
    return { ...stage, items: mergeAiItems(stage.items, items, { stage: 'landing' }) };
  });
  return { ...launch, stages: newStages, totalCost: calcTotalCost(newStages) };
}

function applyCoversToLaunch(launch: ProductLaunch, covers: GeneratedCoverSpec[]): ProductLaunch {
  const generated = coversToItems(covers);
  const newStages = launch.stages.map(stage => {
    if (stage.type !== 'covers') return stage;
    return { ...stage, items: mergeAiItems(stage.items, generated, { stage: 'covers' }) };
  });
  return { ...launch, stages: newStages, totalCost: calcTotalCost(newStages) };
}

function addLogEntry(launch: ProductLaunch, action: string, detail?: string): ProductLaunch {
  return {
    ...launch,
    log: [
      ...(launch.log || []),
      { date: nowISO(), action, detail }
    ]
  };
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      day: '2-digit', month: '2-digit', year: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

const CURRENCY_CONFIG: Record<string, { symbol: string; locale: string }> = {
  Colombia:  { symbol: '$',  locale: 'es-CO' },
  Mexico:    { symbol: '$',  locale: 'es-MX' },
  Ecuador:   { symbol: '$',  locale: 'es-EC' },
  Chile:     { symbol: '$',  locale: 'es-CL' },
  Peru:      { symbol: 'S/', locale: 'es-PE' },
  España:    { symbol: '€',  locale: 'es-ES' },
};

function formatCurrency(amount: number, country?: Country): string {
  const cfg = CURRENCY_CONFIG[country || 'Colombia'] || { symbol: '$', locale: 'es-ES' };
  return cfg.symbol + ' ' + amount.toLocaleString(cfg.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

const STATUS_CONFIG: Record<LaunchStatus, { label: string; bg: string; text: string; dot: string }> = {
  en_desarrollo: {
    label: 'En Desarrollo',
    bg: 'bg-amber-50 dark:bg-amber-950/25',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500'
  },
  pausado: {
    label: 'Pausado',
    bg: 'bg-blue-50 dark:bg-blue-950/25',
    text: 'text-blue-700 dark:text-blue-400',
    dot: 'bg-blue-500'
  },
  lanzado: {
    label: '🚀 Lanzado',
    bg: 'bg-emerald-50 dark:bg-emerald-950/25',
    text: 'text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-500'
  },
  cancelado: {
    label: 'Cancelado',
    bg: 'bg-rose-50 dark:bg-rose-950/25',
    text: 'text-rose-700 dark:text-rose-400',
    dot: 'bg-rose-500'
  }
};

/* ═══════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════ */

const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => {
  const color = progress < 25 ? 'bg-rose-500' : progress < 50 ? 'bg-amber-500' : progress < 75 ? 'bg-blue-500' : 'bg-emerald-500';
  return (
    <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, progress)}%` }} />
    </div>
  );
};

const COST_TYPE_CONFIG: Record<AssetCostType, { icon: React.ReactNode; label: string; placeholder: string }> = {
  cop: { icon: <DollarSign className="w-3 h-3" />, label: 'COP', placeholder: '15,000' },
  token: { icon: <Coins className="w-3 h-3" />, label: 'Tokens', placeholder: '3 tokens' }
};

function formatAssetCost(item: LaunchStageItem): string {
  if (!item.costLabel) {
    if (item.costType === 'cop' && item.cost) return `$ ${item.cost.toLocaleString('es-CO')} COP`;
    return '';
  }
  return item.costLabel;
}

function parseCopValue(label: string): number {
  const cleaned = label.replace(/[^\d]/g, '');
  return Number(cleaned) || 0;
}

function calcAssetsInvestment(items: LaunchStageItem[], country: Country): { copTotal: number; otherItems: LaunchStageItem[] } {
  const copItems = items.filter(i => i.costType === 'cop' && i.cost);
  const otherItems = items.filter(i => i.costType && i.costType !== 'cop' && i.costLabel);
  const copTotal = copItems.reduce((sum, i) => sum + (i.cost || 0), 0);
  return { copTotal, otherItems };
}

const AssetAiResultModal: React.FC<{
  item: LaunchStageItem;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const [tab, setTab] = useState<'scene' | 'context' | 'script'>('scene');
  const tabs = [
    { id: 'scene' as const, label: 'Scene' },
    { id: 'context' as const, label: 'Context' },
    { id: 'script' as const, label: 'Guión' }
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={e => e.stopPropagation()}
          className="relative max-w-4xl max-h-[92vh] w-11/12 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Resultado IA: {item.description}</span>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex border-b border-zinc-200 dark:border-zinc-700 shrink-0 overflow-x-auto">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                    : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 p-4 overflow-y-auto min-h-[300px]">
            <pre className="text-[12px] leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-sans">
              {tab === 'scene' && (item.scene || 'Sin Scene generado.')}
              {tab === 'context' && (item.sampleContext || 'Sin Sample Context generado.')}
              {tab === 'script' && (item.script || 'Sin Guión generado.')}
            </pre>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

const ChecklistItemRow: React.FC<{
  item: LaunchStageItem;
  stageId: string;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  blocked: boolean;
  autoEdit?: boolean;
}> = ({
  item,
  stageId,
  onToggle,
  onUpdateItem,
  onDeleteItem,
  blocked,
  autoEdit
}) => {
  const [editing, setEditing] = useState(autoEdit || !item.description);
  const [value, setValue] = useState(item.description);

  const save = () => {
    const trimmed = value.trim();
    if (trimmed) {
      onUpdateItem(stageId, item.id, { description: trimmed });
    }
    setEditing(false);
  };

  return (
    <div className={`flex items-center gap-2 py-2 px-2 rounded-xl transition-colors ${editing ? 'bg-zinc-50 dark:bg-zinc-800/20 border border-zinc-200 dark:border-zinc-700' : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/20'}`}>
      {/* Checkbox */}
      <button
        onClick={() => !blocked && item.description && onToggle(stageId, item.id)}
        disabled={blocked || !item.description}
        className="shrink-0 cursor-pointer disabled:cursor-not-allowed"
        title={!item.description ? 'Guarda un name primero' : (blocked ? 'Completa la etapa anterior primero' : (item.completed ? 'Marcar como pendiente' : 'Marcar como completado'))}
      >
        {item.completed ? (
          <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#00c896' }}>
            <Check className="w-3 h-3 text-white stroke-[3]" />
          </div>
        ) : (
          <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
        )}
      </button>

      {/* Name */}
      <div className="flex-1 min-w-0">
        {editing ? (
          <input
            type="text"
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
            className="w-full text-xs px-1.5 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400"
            autoFocus
            placeholder="Nombre de la tarea"
          />
        ) : (
          <span className={`text-xs font-medium truncate ${item.completed ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
            {item.description}
          </span>
        )}
      </div>

      {/* Actions */}
      {!blocked && (
        <div className="flex items-center gap-1 shrink-0">
          {editing ? (
            <button
              onClick={save}
              className="p-0.5 text-emerald-500 hover:text-emerald-600 transition cursor-pointer"
              title="Guardar nombre"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
            </button>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="p-0.5 text-zinc-400 hover:text-indigo-500 transition cursor-pointer"
              title="Editar nombre"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => onDeleteItem(stageId, item.id)}
            className="p-0.5 text-zinc-400 hover:text-rose-500 transition cursor-pointer"
            title="Eliminar tarea"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

const AssetItemRow: React.FC<{
  item: LaunchStageItem;
  stageId: string;
  launch: ProductLaunch;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  blocked: boolean;
  autoEdit?: boolean;
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
}> = ({
  item,
  stageId,
  launch,
  onToggle,
  onUpdateItem,
  onDeleteItem,
  blocked,
  autoEdit,
  onGenerateAiItem
}) => {
  const [expanded, setExpanded] = useState(false);
  const [editingDesc, setEditingDesc] = useState(autoEdit || !item.description);
  const [descValue, setDescValue] = useState(item.description);
  const [showCostPopover, setShowCostPopover] = useState(false);
  const [costType, setCostType] = useState<AssetCostType>(item.costType || 'cop');
  const [costValue, setCostValue] = useState(item.costLabel || '');
  const [viewingResult, setViewingResult] = useState(false);
  const costPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (costPopoverRef.current && !costPopoverRef.current.contains(e.target as Node)) {
        setShowCostPopover(false);
      }
    }
    if (showCostPopover) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showCostPopover]);

  const saveDesc = () => {
    const trimmed = descValue.trim();
    if (trimmed) {
      onUpdateItem(stageId, item.id, { description: trimmed });
    }
    setEditingDesc(false);
  };

  const saveCost = () => {
    const trimmed = costValue.trim();
    if (!trimmed) {
      onUpdateItem(stageId, item.id, { cost: 0, costType: 'cop', costLabel: '' });
    } else {
      const numericCost = costType === 'cop' ? parseCopValue(trimmed) : 0;
      onUpdateItem(stageId, item.id, {
        cost: numericCost,
        costType,
        costLabel: trimmed
      });
    }
    setShowCostPopover(false);
  };

  const hasProductionContent = !!(item.scene || item.sampleContext || item.script);

  return (
    <>
      <div className={`border rounded-xl transition-all ${expanded ? 'bg-zinc-50/80 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700' : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/20'}`}>
        {/* Main row */}
        <div
          className={`flex items-center gap-2 py-2 px-2 rounded-xl cursor-pointer ${blocked ? 'opacity-60' : ''}`}
          onClick={() => !editingDesc && setExpanded(!expanded)}
        >
          {/* Checkbox */}
          <button
            onClick={e => {
              e.stopPropagation();
              !blocked && item.description && onToggle(stageId, item.id);
            }}
            disabled={blocked || !item.description}
            className="shrink-0 cursor-pointer disabled:cursor-not-allowed"
            title={!item.description ? 'Guarda un name primero' : (blocked ? 'Completa la etapa anterior primero' : (item.completed ? 'Marcar como pendiente' : 'Marcar como completado'))}
          >
            {item.completed ? (
              <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#00c896' }}>
                <Check className="w-3 h-3 text-white stroke-[3]" />
              </div>
            ) : (
              <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
            )}
          </button>

          {/* Title */}
          <div className="flex-1 min-w-0 flex items-center gap-2">
            {editingDesc ? (
              <input
                type="text"
                value={descValue}
                onChange={e => setDescValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveDesc(); if (e.key === 'Escape') setEditingDesc(false); }}
                className="flex-1 text-xs px-1.5 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400"
                autoFocus
              />
            ) : (
              <span className={`text-xs font-medium truncate ${item.completed ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
                {item.description}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
            {!blocked && onGenerateAiItem && item.description && (
              <button
                onClick={() => onGenerateAiItem(launch, 'assets', item)}
                className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition cursor-pointer"
                title="Generar contenido con IA para este ángulo"
              >
                <Sparkles className="w-3 h-3" />
                Generar
              </button>
            )}
            {/* Cost chip */}
            {!editingDesc && (
              <div className="relative shrink-0" ref={costPopoverRef}>
                {formatAssetCost(item) ? (
                  <button
                    onClick={() => setShowCostPopover(!showCostPopover)}
                    className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition"
                  >
                    {COST_TYPE_CONFIG[item.costType || 'cop'].icon}
                    {formatAssetCost(item)}
                  </button>
                ) : (
                  <button
                    onClick={() => setShowCostPopover(true)}
                    className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg transition"
                  >
                    <DollarSign className="w-3 h-3" />
                    Costo
                  </button>
                )}

                {showCostPopover && (
                  <div className="absolute top-full right-0 mt-1 z-20 w-56 p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-lg">
                    <div className="flex gap-1 mb-2">
                      {(Object.keys(COST_TYPE_CONFIG) as AssetCostType[]).map(type => (
                        <button
                          key={type}
                          onClick={() => setCostType(type)}
                          className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-bold rounded-lg transition ${
                            costType === type
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {COST_TYPE_CONFIG[type].icon}
                          {COST_TYPE_CONFIG[type].label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={costValue}
                      onChange={e => setCostValue(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveCost(); if (e.key === 'Escape') setShowCostPopover(false); }}
                      placeholder={COST_TYPE_CONFIG[costType].placeholder}
                      className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 mb-2"
                      autoFocus
                    />
                    <div className="flex justify-end gap-1">
                      <button onClick={() => setShowCostPopover(false)} className="px-2 py-1 text-[10px] text-zinc-500 hover:text-zinc-700">Cancelar</button>
                      <button onClick={saveCost} className="px-2 py-1 text-[10px] font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Guardar</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!blocked && (
              <>
                {editingDesc ? (
                  <button
                    onClick={saveDesc}
                    className="p-0.5 text-emerald-500 hover:text-emerald-600 transition cursor-pointer"
                    title="Guardar descripción"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  </button>
                ) : (
                  <button
                    onClick={() => setEditingDesc(true)}
                    className="p-0.5 text-zinc-400 hover:text-indigo-500 transition cursor-pointer"
                    title="Editar descripción"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => onDeleteItem(stageId, item.id)}
                  className="p-0.5 text-zinc-400 hover:text-rose-500 transition cursor-pointer"
                  title="Eliminar ángulo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </div>
        </div>

        {/* Expanded content */}
        <AnimatePresence>
          {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
              <div className="px-2 pb-3 pt-1 space-y-3" onClick={e => e.stopPropagation()}>
                {/* Production fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Scene</label>
                    <textarea
                      value={item.scene || ''}
                      onChange={e => onUpdateItem(stageId, item.id, { scene: e.target.value })}
                      rows={calculateRows(item.scene || '', 2, 10)}
                      className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                      placeholder="Descripción visual: fondo, producto, cámara, duración..."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Sample Context</label>
                    <textarea
                      value={item.sampleContext || ''}
                      onChange={e => onUpdateItem(stageId, item.id, { sampleContext: e.target.value })}
                      rows={calculateRows(item.sampleContext || '', 2, 8)}
                      className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                      placeholder="Contexto premium para el locutor: tono, emoción, estilo..."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Guión (voz en off)</label>
                    <textarea
                      value={item.script || ''}
                      onChange={e => onUpdateItem(stageId, item.id, { script: e.target.value })}
                      rows={calculateRows(item.script || '', 4, 16)}
                      className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y font-mono"
                      placeholder='[intrigue] Texto con intriga...&#10;[desire] Texto que genera deseo...&#10;[confident] CTA final...'
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {viewingResult && (
        <AssetAiResultModal item={item} onClose={() => setViewingResult(false)} />
      )}
    </>
  );
};

const MarketStudyItemRow: React.FC<{
  item: LaunchStageItem;
  stageId: string;
  launch: ProductLaunch;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  blocked: boolean;
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
}> = ({ item, stageId, launch, onToggle, onUpdateItem, blocked, onGenerateAiItem }) => {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'view' | 'raw'>('view');
  const [markdownValue, setMarkdownValue] = useState(item.aiContent || '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMarkdownValue(item.aiContent || '');
  }, [item.aiContent]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(markdownValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className={`border rounded-xl transition-all ${expanded ? 'bg-zinc-50/80 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700' : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/20'}`}>
      {/* Main row */}
      <div
        className={`flex items-center gap-2 py-2 px-2 rounded-xl cursor-pointer ${blocked ? 'opacity-60' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        {/* Checkbox */}
        <button
          onClick={e => {
            e.stopPropagation();
            !blocked && item.description && onToggle(stageId, item.id);
          }}
          disabled={blocked || !item.description}
          className="shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title={!item.description ? 'Guarda un name primero' : (blocked ? 'Completa la etapa anterior primero' : (item.completed ? 'Marcar como pendiente' : 'Marcar como completado'))}
        >
          {item.completed ? (
            <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#00c896' }}>
              <Check className="w-3 h-3 text-white stroke-[3]" />
            </div>
          ) : (
            <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
          )}
        </button>

        {/* Title */}
        <div className="flex-1 min-w-0">
          <span className={`text-xs font-medium truncate ${item.completed ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
            {item.description}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
          {!blocked && onGenerateAiItem && item.description && (
            <button
              onClick={() => onGenerateAiItem(launch, 'mercado', item)}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition cursor-pointer"
              title="Generar contenido con IA para este item"
            >
              <Sparkles className="w-3 h-3" />
              Generar
            </button>
          )}
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          )}
        </div>
      </div>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="px-2 pb-3 pt-1 space-y-2" onClick={e => e.stopPropagation()}>
              {/* Tabs */}
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-700">
                <div className="flex">
                  <button
                    onClick={() => setTab('view')}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition ${
                      tab === 'view'
                        ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                        : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                    }`}
                  >
                    Vista
                  </button>
                  <button
                    onClick={() => setTab('raw')}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition ${
                      tab === 'raw'
                        ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                        : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                    }`}
                  >
                    Markdown
                  </button>
                </div>
                {tab === 'raw' && (
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition"
                  >
                    {copied ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                )}
              </div>

              {tab === 'view' ? (
                <div
                  className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 overflow-y-auto max-h-[60vh]"
                  dangerouslySetInnerHTML={{ __html: markdownToHtml(markdownValue) }}
                />
              ) : (
                <textarea
                  value={markdownValue}
                  onChange={e => {
                    setMarkdownValue(e.target.value);
                    onUpdateItem(stageId, item.id, { aiContent: e.target.value });
                  }}
                  rows={calculateRows(markdownValue, 6, 24)}
                  className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y font-mono"
                  placeholder="Estudio de mercado en markdown..."
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const AdCopyItemRow: React.FC<{
  item: LaunchStageItem;
  stageId: string;
  launch: ProductLaunch;
  blocked: boolean;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
}> = ({
  item,
  stageId,
  launch,
  blocked,
  onToggle,
  onUpdateItem,
  onDeleteItem,
  onGenerateAiItem
}) => {
  const [expanded, setExpanded] = useState(false);
  const [editingDesc, setEditingDesc] = useState(!item.description);
  const [descValue, setDescValue] = useState(item.description);

  const saveDesc = () => {
    const trimmed = descValue.trim();
    if (trimmed) {
      onUpdateItem(stageId, item.id, { description: trimmed });
    }
    setEditingDesc(false);
  };

  return (
    <div className={`border rounded-xl transition-all ${expanded ? 'bg-zinc-50/80 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700' : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/20'}`}>
      {/* Main row */}
      <div
        className={`flex items-center gap-2 py-2 px-2 rounded-xl cursor-pointer ${blocked ? 'opacity-60' : ''}`}
        onClick={() => !editingDesc && setExpanded(!expanded)}
      >
        {/* Checkbox */}
        <button
          onClick={e => {
            e.stopPropagation();
            !blocked && item.description && onToggle(stageId, item.id);
          }}
          disabled={blocked || !item.description}
          className="shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title={!item.description ? 'Guarda un name primero' : (blocked ? 'Completa la etapa anterior primero' : (item.completed ? 'Marcar como pendiente' : 'Marcar como completado'))}
        >
          {item.completed ? (
            <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#00c896' }}>
              <Check className="w-3 h-3 text-white stroke-[3]" />
            </div>
          ) : (
            <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
          )}
        </button>

        {/* Title */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          {editingDesc ? (
            <input
              type="text"
              value={descValue}
              onChange={e => setDescValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveDesc(); if (e.key === 'Escape') setEditingDesc(false); }}
              className="flex-1 text-xs px-1.5 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400"
              autoFocus
            />
          ) : (
            <span className={`text-xs font-medium truncate ${item.completed ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
              {item.description}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
          {!blocked && onGenerateAiItem && item.description && (
            <button
              onClick={() => onGenerateAiItem(launch, 'copy', item)}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition cursor-pointer"
              title="Generar copy con IA para este ángulo"
            >
              <Sparkles className="w-3 h-3" />
              Generar
            </button>
          )}
          {!blocked && (
            <>
              {editingDesc ? (
                <button
                  onClick={saveDesc}
                  className="p-0.5 text-emerald-500 hover:text-emerald-600 transition cursor-pointer"
                  title="Guardar descripción"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </button>
              ) : (
                <button
                  onClick={() => setEditingDesc(true)}
                  className="p-0.5 text-zinc-400 hover:text-indigo-500 transition cursor-pointer"
                  title="Editar descripción"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => onDeleteItem(stageId, item.id)}
                className="p-0.5 text-zinc-400 hover:text-rose-500 transition cursor-pointer"
                title="Eliminar ángulo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          )}
        </div>
      </div>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="px-2 pb-3 pt-1 space-y-3" onClick={e => e.stopPropagation()}>
              <div className="space-y-2">
                <div>
                  <label htmlFor={`meta-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Meta copy</label>
                  <textarea
                    id={`meta-${item.id}`}
                    value={item.metaCopy || ''}
                    onChange={e => onUpdateItem(stageId, item.id, { metaCopy: e.target.value })}
                    rows={calculateRows(item.metaCopy || '', 2, 8)}
                    className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                    placeholder="Copy para feed y anuncios Meta..."
                  />
                </div>
                <div>
                  <label htmlFor={`tiktok-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">TikTok copy</label>
                  <textarea
                    id={`tiktok-${item.id}`}
                    value={item.tiktokCopy || ''}
                    onChange={e => onUpdateItem(stageId, item.id, { tiktokCopy: e.target.value })}
                    rows={calculateRows(item.tiktokCopy || '', 2, 8)}
                    className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                    placeholder="Versión corta y orgánica para TikTok..."
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const StageItemRow: React.FC<{
  item: LaunchStageItem;
  stageId: string;
  stageType: LaunchStageType;
  launch: ProductLaunch;
  analysis?: Partial<Analysis>;
  aiService?: LaunchAiService;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  blocked: boolean;
  autoEdit?: boolean;
  onGenerateImage?: (item: LaunchStageItem) => void;
  onGenerateAi?: (launch: ProductLaunch, stage: LaunchAiStage) => void;
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
  onShowToast?: (message: string, type?: 'success' | 'error') => void;
}> = ({
  item,
  stageId,
  stageType,
  launch,
  analysis,
  aiService,
  onToggle,
  onUpdateItem,
  onDeleteItem,
  blocked,
  autoEdit,
  onGenerateImage,
  onGenerateAi,
  onGenerateAiItem,
  onShowToast
}) => {
  const [editing, setEditing] = useState<'desc' | 'cost' | 'notes' | null>(
    autoEdit ? 'desc' : null
  );
  const [editValue, setEditValue] = useState(autoEdit ? '' : '');
  const [viewingImage, setViewingImage] = useState(false);
  const [viewingAiContent, setViewingAiContent] = useState<string | null>(null);
  const [showProduction, setShowProduction] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isCopyingPrompt, setIsCopyingPrompt] = useState(false);

  const startEdit = (field: 'desc' | 'cost' | 'notes') => {
    setEditing(field);
    setEditValue(
      field === 'desc' ? item.description :
      field === 'cost' ? (item.cost?.toString() || '') :
      (item.notes || '')
    );
  };

  const saveEdit = () => {
    if (!editing) return;
    const updates: Partial<LaunchStageItem> = {};
    if (editing === 'desc' && editValue.trim()) updates.description = editValue.trim();
    if (editing === 'cost') updates.cost = Number(editValue) || 0;
    if (editing === 'notes') updates.notes = editValue;
    onUpdateItem(stageId, item.id, updates);
    setEditing(null);
  };

  const writeToClipboard = async (text: string): Promise<boolean> => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fall through to textarea fallback
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
      return false;
    }
  };

  const handleCopyPrompt = async () => {
    if (!aiService || !analysis) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (!item.description) return;

    setIsCopyingPrompt(true);
    try {
      let prompt = item.generatedPrompt;
      if (!prompt) {
        if (stageType === 'covers') {
          prompt = await aiService.generateCoverPrompt(launch, analysis, item);
        } else if (stageType === 'landing') {
          const result = await aiService.generateLandingSectionText(launch, analysis, item);
          prompt = result.prompt;
        } else {
          onShowToast?.('Copiar prompt solo está disponible para covers y landing', 'error');
          return;
        }
      }

      if (prompt) {
        onUpdateItem(stageId, item.id, {
          generatedPrompt: prompt,
          generatedJson: item.generatedJson
        });
        const copied = await writeToClipboard(prompt);
        onShowToast?.(copied ? 'Prompt copiado' : 'No se pudo copiar el prompt', copied ? 'success' : 'error');
      }
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar el prompt', 'error');
    } finally {
      setIsCopyingPrompt(false);
    }
  };

  return (
    <>
    <div className={`flex items-start gap-2 py-1.5 px-2 rounded-lg transition-colors ${item.completed ? 'bg-zinc-50/50 dark:bg-zinc-800/20' : ''} ${blocked ? 'opacity-60' : ''}`}>
      {/* Checkbox */}
      <button
        onClick={() => !blocked && item.description && onToggle(stageId, item.id)}
        disabled={blocked || !item.description}
        className="mt-0.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
        title={!item.description ? 'Guarda un name primero' : (blocked ? 'Completa la etapa anterior primero' : (item.completed ? 'Marcar como pendiente' : 'Marcar como completado'))}
      >
        {item.completed ? (
          <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#00c896' }}>
            <Check className="w-3 h-3 text-white stroke-[3]" />
          </div>
        ) : (
          <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
        )}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {editing === 'desc' ? (
          <div className="flex gap-1">
            <input
              type="text"
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null); }}
              className="flex-1 text-xs px-1.5 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400"
              autoFocus
            />
          </div>
        ) : (
          <span className={`text-xs font-medium ${item.completed ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
            {item.description}
          </span>
        )}

        {/* Meta row: cost + notes + dates */}
        <div className="flex items-center gap-2 mt-0.5">
          {item.cost ? (
            <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">💰 {formatCurrency(item.cost, launch.country)}</span>
          ) : null}
          {item.notes ? (
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 italic truncate max-w-[150px]">{item.notes}</span>
          ) : null}
        </div>
      </div>

      {/* Image buttons — inline entre contenido y acciones */}
      {!blocked && isImageStage(stageType) && onGenerateImage && item.description && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onGenerateImage(item)}
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-bold rounded-lg transition cursor-pointer select-none ${
              item.imageUrl
                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
                : 'text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700'
            }`}
            title={item.imageUrl ? 'Imagen generada - Regenerar' : 'Generar imagen para este item'}
          >
            <Image className="w-3 h-3" />
            {item.imageUrl ? 'Regenerar' : 'Generar Imagen'}
          </button>
          <button
            onClick={handleCopyPrompt}
            disabled={isCopyingPrompt}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none"
            title="Copiar prompt al portapapeles"
          >
            {isCopyingPrompt ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            Copiar prompt
          </button>
          <button
            onClick={() => setShowPrompt(!showPrompt)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition cursor-pointer select-none"
            title={showPrompt ? 'Ocultar prompt' : 'Ver prompt generado'}
          >
            <Eye className="w-3 h-3" />
            {showPrompt ? 'Ocultar' : 'Ver prompt'}
          </button>
          <button
            onClick={() => item.imageUrl && setViewingImage(true)}
            disabled={!item.imageUrl}
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-bold rounded-lg transition shrink-0 select-none ${
              item.imageUrl
                ? 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 cursor-pointer'
                : 'text-zinc-300 dark:text-zinc-600 bg-transparent border border-dashed border-zinc-200 dark:border-zinc-700 cursor-default'
            }`}
            title={item.imageUrl ? 'Ver imagen generada' : 'Primero generá una imagen'}
          >
            <Eye className="w-3 h-3" />
            Ver imagen
          </button>
        </div>
      )}

      {/* Prompt viewer for image stages */}
      {showPrompt && isImageStage(stageType) && (
        <div className="w-full my-2">
          <textarea
            value={item.generatedPrompt || ''}
            readOnly
            rows={calculateRows(item.generatedPrompt || '', 3, 12)}
            className="w-full text-[10px] px-2 py-1 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-mono resize-y"
            placeholder="El prompt generado aparecerá aquí..."
          />
        </div>
      )}

      {/* Individual Generar button for AI text stages */}
      {!blocked && isAiStage(stageType) && !isImageStage(stageType) && onGenerateAiItem && item.description && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onGenerateAiItem(launch, stageType as LaunchAiStage, item)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition cursor-pointer select-none"
            title="Generar contenido con IA para este item"
          >
            <Sparkles className="w-3 h-3" />
            Generar
          </button>
        </div>
      )}

      {/* Actions (only when not blocked) */}
      {!blocked && (
        <div className="flex items-center gap-0.5 shrink-0">
          {editing === 'cost' ? (
            <div className="flex gap-0.5 items-center">
              <input
                type="number"
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null); }}
                className="w-16 text-[10px] px-1 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400"
                autoFocus
                placeholder="$"
              />
              <button onClick={saveEdit} className="p-0.5 text-emerald-500 hover:text-emerald-600 transition-all duration-300 cursor-pointer select-none" title="Guardar costo"><Check className="w-3 h-3 stroke-[2.5]" /></button>
            </div>
          ) : (
            <button onClick={() => startEdit('cost')} className="p-0.5 text-zinc-400 hover:text-indigo-500 transition-all duration-300 cursor-pointer select-none" title="Agregar costo">
              <DollarSign className="w-4 h-4" />
            </button>
          )}
          {editing === 'notes' ? (
            <div className="flex gap-0.5 items-center">
              <input
                type="text"
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null); }}
                className="w-24 text-[10px] px-1 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400"
                autoFocus
                placeholder="Nota..."
              />
              <button onClick={saveEdit} className="p-0.5 text-emerald-500 hover:text-emerald-600 transition-all duration-300 cursor-pointer select-none" title="Guardar nota"><Check className="w-3 h-3 stroke-[2.5]" /></button>
            </div>
          ) : (
            <button onClick={() => startEdit('notes')} className="p-0.5 text-zinc-400 hover:text-indigo-500 transition-all duration-300 cursor-pointer select-none" title="Agregar nota">
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
          {editing === 'desc' ? (
            <button onClick={saveEdit} className="p-0.5 text-emerald-500 hover:text-emerald-600 transition-all duration-300 cursor-pointer select-none" title="Guardar descripción">
              <Check className="w-4 h-4 stroke-[2.5]" />
            </button>
          ) : (
            <button onClick={() => startEdit('desc')} className="p-0.5 text-zinc-400 hover:text-indigo-500 transition-all duration-300 cursor-pointer select-none" title="Editar descripción">
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {stageType !== 'mercado' && (
            <button onClick={() => onDeleteItem(stageId, item.id)} className="p-0.5 text-zinc-400 hover:text-rose-500 transition-all duration-300 cursor-pointer select-none" title="Eliminar item">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>

      {/* Production sheet for assets items */}
      {stageType === 'assets' && !blocked && (
        <div className="ml-9">
          <button
            onClick={() => setShowProduction(!showProduction)}
            className="flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 hover:text-amber-600 dark:hover:text-amber-300 transition cursor-pointer select-none mt-1"
          >
            <ClipboardEdit className="w-3 h-3" />
            {showProduction ? 'Ocultar ficha' : 'Ficha de producción'}
          </button>
          {showProduction && (
            <div className="mt-1.5 space-y-2 pb-2">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Scene</label>
                <textarea
                  value={item.scene || ''}
                  onChange={e => onUpdateItem(stageId, item.id, { scene: e.target.value })}
                  rows={calculateRows(item.scene || '', 2, 10)}
                  className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                  placeholder="Descripción visual: fondo, producto, cámara, duración..."
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Sample Context</label>
                <textarea
                  value={item.sampleContext || ''}
                  onChange={e => onUpdateItem(stageId, item.id, { sampleContext: e.target.value })}
                  rows={calculateRows(item.sampleContext || '', 2, 8)}
                  className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                  placeholder="Contexto premium para el locutor: tono, emoción, estilo..."
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Guión (voz en off)</label>
                <textarea
                  value={item.script || ''}
                  onChange={e => onUpdateItem(stageId, item.id, { script: e.target.value })}
                  rows={calculateRows(item.script || '', 4, 16)}
                  className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y font-mono"
                  placeholder='[intrigue] Texto con intriga...
[desire] Texto que genera deseo...
[confident] CTA final...'
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full-size image viewer modal */}
      <AnimatePresence>
        {viewingImage && item.imageUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewingImage(false)}
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="relative max-w-4xl max-h-[90vh] w-full h-full flex items-center justify-center"
            >
              <button
                onClick={() => setViewingImage(false)}
                className="absolute -top-3 -right-3 z-10 p-1.5 bg-white dark:bg-zinc-800 rounded-full shadow-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition cursor-pointer"
              >
                <X className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
              </button>
              <img
                src={item.imageUrl}
                alt={item.description}
                className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI result viewer modal */}
      <AnimatePresence>
        {viewingAiContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewingAiContent(null)}
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="relative max-w-5xl max-h-[92vh] w-11/12 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-200 dark:border-zinc-700">
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Resultado IA</span>
                <button
                  onClick={() => setViewingAiContent(null)}
                  className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[calc(92vh-48px)]">
                <pre className="text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-sans">
                  {viewingAiContent}
                </pre>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const NamingEditor: React.FC<{
  launch: ProductLaunch;
  stage: LaunchStage;
  isGenerating?: boolean;
  disabled?: boolean;
  onUpdateLaunch: (launchId: number, updates: Partial<ProductLaunch>) => void;
  onGenerateAi?: (launch: ProductLaunch, stage: LaunchAiStage) => void;
}> = ({ launch, stage, isGenerating, disabled, onUpdateLaunch, onGenerateAi }) => {
  const [selectedId, setSelectedId] = useState<string | null>(stage.items[0]?.id ?? null);
  const [editingText, setEditingText] = useState<string>(stage.items[0]?.description ?? '');

  const isAccepted = useMemo(() => {
    const hasChosen = !!launch.chosenName?.trim() && !!launch.chosenPromise?.trim();
    const oneCompletedItem = stage.items.length === 1 && stage.items[0]?.completed;
    return hasChosen && oneCompletedItem;
  }, [launch.chosenName, launch.chosenPromise, stage.items]);

  const promiseWordCount = useMemo(() => {
    const separator = ' - ';
    const idx = editingText.indexOf(separator);
    const promise = idx >= 0 ? editingText.slice(idx + separator.length).trim() : '';
    return promise.split(/\s+/).filter(Boolean).length;
  }, [editingText]);

  const promiseTooLong = promiseWordCount > 7;

  useEffect(() => {
    if (isAccepted) return;
    const selected = stage.items.find(item => item.id === selectedId);
    if (selected) {
      setEditingText(selected.description);
    } else if (stage.items.length > 0) {
      setSelectedId(stage.items[0].id);
      setEditingText(stage.items[0].description);
    } else {
      setSelectedId(null);
      setEditingText('');
    }
  }, [stage.items, selectedId, isAccepted]);

  const handleAccept = () => {
    const trimmed = editingText.trim();
    if (!trimmed || promiseTooLong) return;

    const separator = ' - ';
    const idx = trimmed.indexOf(separator);
    let chosenName = trimmed;
    let chosenPromise = '';
    if (idx >= 0) {
      chosenName = trimmed.slice(0, idx).trim();
      chosenPromise = trimmed.slice(idx + separator.length).trim();
    }

    onUpdateLaunch(launch.id, { chosenName, chosenPromise });
  };

  if (stage.items.length === 0) {
    return (
      <div className="px-2 pb-2">
        <button
          onClick={() => onGenerateAi?.(launch, 'naming')}
          disabled={isGenerating || disabled}
          className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none"
        >
          {isGenerating ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Sparkles className="w-3 h-3" />
          )}
          ✨ Generar Naming con IA
        </button>
      </div>
    );
  }

  if (isAccepted) {
    return (
      <div className="px-2 pb-2">
        <div className="p-2 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block">
              Elegido
            </span>
            <span className="text-xs text-emerald-800 dark:text-emerald-300">
              {launch.chosenName} — {launch.chosenPromise}
            </span>
          </div>
          <button
            onClick={() => onGenerateAi?.(launch, 'naming')}
            disabled={isGenerating || disabled}
            className="shrink-0 flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none"
          >
            {isGenerating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <RotateCcw className="w-3 h-3" />
            )}
            Cambiar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-2 pb-2 space-y-3">
      <div className="space-y-1.5">
        {stage.items.map(item => (
          <label
            key={item.id}
            className={`flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition ${
              selectedId === item.id
                ? 'bg-indigo-50/60 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
            }`}
          >
            <input
              type="radio"
              name={`naming-option-${launch.id}`}
              checked={selectedId === item.id}
              onChange={() => setSelectedId(item.id)}
              className="mt-0.5 shrink-0 accent-indigo-600"
            />
            <span className="text-xs text-zinc-700 dark:text-zinc-300 leading-snug">
              {item.description}
            </span>
          </label>
        ))}
      </div>

      <div>
        <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">
          Opción seleccionada (editable)
        </label>
        <textarea
          value={editingText}
          onChange={e => setEditingText(e.target.value)}
          rows={calculateRows(editingText, 2, 4)}
          className={`w-full text-[11px] px-2 py-1 border rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y ${
            promiseTooLong
              ? 'border-rose-300 dark:border-rose-700'
              : 'border-zinc-300 dark:border-zinc-700'
          }`}
          placeholder="Nombre™ - Promesa del producto"
        />
        <p
          className={`text-[10px] mt-0.5 ${
            promiseTooLong
              ? 'text-rose-600 dark:text-rose-400 font-bold'
              : 'text-zinc-400'
          }`}
        >
          {promiseTooLong
            ? `La promesa tiene ${promiseWordCount} palabras (máximo 7).`
            : `Palabras en la promesa: ${promiseWordCount}/7`}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onGenerateAi?.(launch, 'naming')}
          disabled={isGenerating || disabled}
          className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none"
        >
          {isGenerating ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <RotateCcw className="w-3 h-3" />
          )}
          Regenerar
        </button>
        <button
          onClick={handleAccept}
          disabled={promiseTooLong}
          className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 dark:disabled:bg-emerald-800 rounded-lg transition cursor-pointer select-none"
        >
          <Check className="w-3 h-3" />
          Aceptar
        </button>
      </div>
    </div>
  );
};

const AssetsAddItemDropdown: React.FC<{
  stage: LaunchStage;
  blocked: boolean;
  onAddItem: (item: LaunchStageItem) => void;
  onNotify: (message: string) => void;
}> = ({ stage, blocked, onAddItem, onNotify }) => {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setMenuStyle({
      position: 'fixed',
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 256)
    });
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const clickedTrigger = triggerRef.current && triggerRef.current.contains(target);
      const clickedMenu = menuRef.current && menuRef.current.contains(target);
      if (!clickedTrigger && !clickedMenu) {
        setOpen(false);
      }
    }
    if (open) {
      updatePosition();
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('resize', updatePosition);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [open, updatePosition]);

  const handleSelect = (itemType: 'angle' | 'checklist') => {
    const hasPending = stage.items.some(item => !item.description);
    if (hasPending) {
      onNotify('Guarda la substage actual antes de agregar otra');
      setOpen(false);
      return;
    }
    const newItem: LaunchStageItem = {
      id: generateId(),
      description: '',
      completed: false,
      itemType
    };
    setOpen(false);
    onAddItem(newItem);
  };

  const toggleOpen = () => {
    if (!open) {
      updatePosition();
    }
    setOpen(!open);
  };

  if (blocked) return null;

  return (
    <>
      <button
        ref={triggerRef}
        onClick={toggleOpen}
        className="flex items-center gap-1 text-[10px] text-zinc-400 hover:text-indigo-500 transition-colors px-2 py-1 mt-1 cursor-pointer select-none"
      >
        Agregar item
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          className="z-[100] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xl overflow-hidden"
          style={menuStyle}
        >
          <button
            onClick={() => handleSelect('angle')}
            className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
          >
            <span>✨</span>
            <span>Nuevo Ángulo de Venta (IA)</span>
          </button>
          <button
            onClick={() => handleSelect('checklist')}
            className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors border-t border-zinc-100 dark:border-zinc-800 cursor-pointer"
          >
            <span>✅</span>
            <span>Nueva Tarea de Control (Checklist)</span>
          </button>
        </div>,
        document.body
      )}
    </>
  );
};

const StageSection: React.FC<{
  stage: LaunchStage;
  launch: ProductLaunch;
  analysis?: Partial<Analysis>;
  aiService?: LaunchAiService;
  onToggleItem: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  onUpdateStage: (stageId: string, updates: Partial<LaunchStage>) => void;
  onUpdateLaunch?: (launchId: number, updates: Partial<ProductLaunch>) => void;
  onGenerateAi?: (launch: ProductLaunch, stage: LaunchAiStage) => void;
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
  onOpenAiResults?: (launch: ProductLaunch, stage: LaunchAiStage) => void;
  onGenerateImage?: (launch: ProductLaunch, stage: LaunchAiStage) => void;
  onGenerateImageItem?: (item: LaunchStageItem) => void;
  onShowToast?: (message: string, type?: 'success' | 'error') => void;
  isGenerating?: boolean;
}> = ({
  stage,
  launch,
  analysis,
  aiService,
  onToggleItem,
  onUpdateItem,
  onDeleteItem,
  onUpdateStage,
  onUpdateLaunch,
  onGenerateAi,
  onGenerateAiItem,
  onOpenAiResults,
  onGenerateImage,
  onGenerateImageItem,
  onShowToast,
  isGenerating
}) => {
  const [expanded, setExpanded] = useState(true);
  const blocked = isStageBlocked(launch, stage);
  const progress = calcStageProgress(stage);
  const [editingDeadline, setEditingDeadline] = useState(false);
  const [editingAssignee, setEditingAssignee] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [lastCreatedItemId, setLastCreatedItemId] = useState<string | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <div data-testid={`stage-${stage.type}`} className={`relative border border-zinc-200 dark:border-zinc-800 rounded-xl transition-all ${blocked ? 'opacity-70' : ''} ${stage.completed ? 'border-emerald-200 dark:border-emerald-900' : ''}`}>
      {/* Stage header */}
      <div
        className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${stage.completed ? 'bg-emerald-50/50 dark:bg-emerald-950/10' : 'bg-zinc-50/50 dark:bg-zinc-900/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/40'}`}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2 min-w-0">
          {blocked ? <Lock className="w-3.5 h-3.5 text-zinc-400" /> : stage.completed ? (
  <div className="w-4 h-4 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#00c896' }}>
    <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
  </div>
) : <Circle className="w-3.5 h-3.5 text-amber-400" />}
          <span className={`text-xs font-bold ${stage.completed ? 'text-emerald-700 dark:text-emerald-400' : 'text-zinc-700 dark:text-zinc-300'}`}>
            {stage.name}
          </span>
          <span className="text-[10px] font-bold text-zinc-400">{progress}%</span>
        </div>
          <div className="flex items-center gap-2">
            {isAiStage(stage.type) && onGenerateAi && onOpenAiResults && (
              <div className="flex items-center gap-1">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    if (
                      window.confirm(
                        '¿Estás seguro? Se perderán los cambios manuales y se generará nuevo contenido con IA.'
                      )
                    ) {
                      onGenerateAi(launch, stage.type);
                    }
                  }}
                  disabled={isGenerating || blocked}
                  className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {launch.aiResults?.[stage.type] ? (
                    <RotateCcw className="w-3 h-3" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  {launch.aiResults?.[stage.type] ? 'Regenerar' : 'Generar'}
                </button>
                {stage.type !== 'mercado' && (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      onOpenAiResults(launch, stage.type);
                    }}
                    disabled={isGenerating}
                    className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    Ver resultado
                  </button>
                )}
                {stage.type === 'assets' && stage.items.length > 0 && (
                  (() => {
                    const { copTotal, otherItems } = calcAssetsInvestment(stage.items, launch.country);
                    const hasAnyCost = copTotal > 0 || otherItems.length > 0;
                    return hasAnyCost ? (
                      <div
                        className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-lg"
                        title="Inversión total estimada"
                      >
                        <DollarSign className="w-3 h-3" />
                        <span>
                          {copTotal > 0 && formatCurrency(copTotal, launch.country)}
                          {copTotal > 0 && otherItems.length > 0 && ' + '}
                          {otherItems.map((i, idx) => (
                            <span key={i.id}>
                              {i.costLabel}
                              {idx < otherItems.length - 1 && ', '}
                            </span>
                          ))}
                        </span>
                      </div>
                    ) : null;
                  })()
                )}
              </div>
            )}
          {isImageStage(stage.type) && onGenerateImage && (
            <button
              onClick={e => {
                e.stopPropagation();
                onGenerateImage(launch, stage.type as LaunchAiStage);
              }}
              disabled={isGenerating}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Image className="w-3 h-3" />
              Generar TODAS
            </button>
          )}
          {stage.deadline && (
            <span className="text-[10px] text-zinc-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(stage.deadline)}
            </span>
          )}
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-3 pb-1">
        <ProgressBar progress={progress} />
      </div>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="px-3 pb-2 space-y-0.5">
              {/* Blocked notice */}
              {blocked && (
                <div className="flex items-center gap-1.5 px-2 py-1.5 mb-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                  <Lock className="w-3 h-3 text-zinc-400" />
                  <span className="text-[10px] text-zinc-500 italic">Completa la etapa anterior para desbloquear</span>
                </div>
              )}

              {/* Stage metadata */}
              {stage.type !== 'mercado' && (
                <div className="flex items-center gap-2 px-2 pb-1">
                  {/* Deadline */}
                  {editingDeadline ? (
                    <div className="flex gap-1 items-center">
                      <Calendar className="w-3 h-3 text-zinc-400" />
                      <input
                        type="date"
                        value={stage.deadline || ''}
                        onChange={e => {
                          onUpdateStage(stage.id, { deadline: e.target.value });
                          setEditingDeadline(false);
                        }}
                        className="text-[10px] px-1 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800"
                        autoFocus
                      />
                      <button onClick={() => setEditingDeadline(false)} className="p-0.5 text-zinc-400 cursor-pointer"><X className="w-3 h-3" /></button>
                    </div>
                  ) : (
                    <button onClick={() => setEditingDeadline(true)} className="flex items-center gap-1 text-[10px] text-zinc-400 hover:text-indigo-500 transition-colors cursor-pointer">
                      <Calendar className="w-3 h-3" />
                      {stage.deadline ? formatDate(stage.deadline) : 'Agregar date límite'}
                    </button>
                  )}

                  {/* Ejecutor */}
                  {editingAssignee ? (
                    <div className="flex gap-1 items-center">
                      <span className="text-[10px] text-zinc-400">👤</span>
                      <input
                        type="text"
                        value={stage.assignee || ''}
                        onChange={e => {
                          onUpdateStage(stage.id, { assignee: e.target.value });
                        }}
                        onKeyDown={e => { if (e.key === 'Enter') setEditingAssignee(false); if (e.key === 'Escape') setEditingAssignee(false); }}
                        className="text-[10px] px-1 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 w-24"
                        autoFocus
                        placeholder="Nombre"
                      />
                      <button onClick={() => setEditingAssignee(false)} className="p-0.5 text-zinc-400 cursor-pointer"><X className="w-3 h-3" /></button>
                    </div>
                  ) : (
                    <button onClick={() => setEditingAssignee(true)} className="flex items-center gap-1 text-[10px] text-zinc-400 hover:text-indigo-500 transition-colors cursor-pointer">
                      <span>👤</span>
                      {stage.assignee || 'Asignar'}
                    </button>
                  )}
                </div>
              )}

              {/* Naming editor */}
              {stage.type === 'naming' && onUpdateLaunch && (
                <NamingEditor
                  launch={launch}
                  stage={stage}
                  isGenerating={isGenerating}
                  disabled={blocked}
                  onUpdateLaunch={onUpdateLaunch}
                  onGenerateAi={onGenerateAi}
                />
              )}

              {/* Items */}
              {stage.type !== 'naming' && (
                <div className="space-y-0.5">
                  {stage.items.map(item =>
                    stage.type === 'assets' ? (
                      item.itemType === 'checklist' ? (
                        <ChecklistItemRow
                          key={item.id}
                          item={item}
                          stageId={stage.id}
                          onToggle={onToggleItem}
                          onUpdateItem={onUpdateItem}
                          onDeleteItem={onDeleteItem}
                          blocked={blocked}
                          autoEdit={item.id === lastCreatedItemId}
                        />
                      ) : (
                        <AssetItemRow
                          key={item.id}
                          item={item}
                          stageId={stage.id}
                          launch={launch}
                          onToggle={onToggleItem}
                          onUpdateItem={onUpdateItem}
                          onDeleteItem={onDeleteItem}
                          blocked={blocked}
                          autoEdit={item.id === lastCreatedItemId}
                          onGenerateAiItem={onGenerateAiItem}
                        />
                      )
                    ) : stage.type === 'mercado' ? (
                      <MarketStudyItemRow
                        key={item.id}
                        item={item}
                        stageId={stage.id}
                        launch={launch}
                        onToggle={onToggleItem}
                        onUpdateItem={onUpdateItem}
                        blocked={blocked}
                        onGenerateAiItem={onGenerateAiItem}
                      />
                    ) : stage.type === 'copy' ? (
                      <AdCopyItemRow
                        key={item.id}
                        item={item}
                        stageId={stage.id}
                        launch={launch}
                        onToggle={onToggleItem}
                        onUpdateItem={onUpdateItem}
                        onDeleteItem={onDeleteItem}
                        blocked={blocked}
                        onGenerateAiItem={onGenerateAiItem}
                      />
                    ) : (
                      <StageItemRow
                        key={item.id}
                        item={item}
                        stageId={stage.id}
                        launch={launch}
                        stageType={stage.type}
                        analysis={analysis}
                        aiService={aiService}
                        onToggle={onToggleItem}
                        onUpdateItem={onUpdateItem}
                        onDeleteItem={onDeleteItem}
                        blocked={blocked}
                        autoEdit={item.id === lastCreatedItemId}
                        onGenerateImage={onGenerateImageItem}
                        onGenerateAi={onGenerateAi}
                        onGenerateAiItem={onGenerateAiItem}
                        onShowToast={onShowToast}
                      />
                    )
                  )}
                </div>
              )}

              {/* Add item dropdown — shows toast if there's a pending item without description */}
              {!blocked && stage.type === 'assets' && (
                <>
                  <AssetsAddItemDropdown
                    stage={stage}
                    blocked={blocked}
                    onAddItem={newItem => {
                      setLastCreatedItemId(newItem.id);
                      onUpdateItem(stage.id, newItem.id, newItem);
                    }}
                    onNotify={setNotification}
                  />
                  {notification && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold px-2 py-1 animate-pulse">
                      {notification}
                    </div>
                  )}
                </>
              )}

              {!blocked && stage.type !== 'assets' && stage.type !== 'naming' && stage.type !== 'mercado' && (
                <>
                  <button
                    onClick={() => {
                      const hasPending = stage.items.some(item => !item.description);
                      if (hasPending) {
                        setNotification('Guarda la substage actual antes de agregar otra');
                        return;
                      }
                      const newItem: LaunchStageItem = {
                        id: generateId(),
                        description: '',
                        completed: false
                      };
                      setLastCreatedItemId(newItem.id);
                      onUpdateItem(stage.id, newItem.id, newItem);
                    }}
                    className="flex items-center gap-1 text-[10px] text-zinc-400 hover:text-indigo-500 transition-colors px-2 py-1 mt-1 cursor-pointer select-none"
                  >
                    Agregar item
                  </button>
                  {notification && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold px-2 py-1 animate-pulse">
                      {notification}
                    </div>
                  )}
                </>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ActivityLog: React.FC<{ log: LaunchLogEntry[] }> = ({ log }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2 bg-zinc-50/50 dark:bg-zinc-900/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">Historial de Actividad</span>
          <span className="text-[10px] font-bold text-zinc-400 bg-zinc-200 dark:bg-zinc-700 px-1.5 py-0.5 rounded-full">{log.length}</span>
        </div>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-2 max-h-48 overflow-y-auto space-y-1">
              {log.length === 0 ? (
                <p className="text-[10px] text-zinc-400 italic py-2 text-center">Sin actividad registrada</p>
              ) : (
                [...log].reverse().map((entry, i) => (
                  <div key={i} className="flex items-start gap-2 py-1 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <span className="text-[10px] text-zinc-400 shrink-0 w-14">{formatDate(entry.date)}</span>
                    <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-400 shrink-0">{entry.action}</span>
                    {entry.detail && <span className="text-[10px] text-zinc-400 italic">{entry.detail}</span>}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */

interface ProductLaunchPanelProps {
  adAccounts: string[];
  analyses: Analysis[];
  aiContainer: AppContainer;
  onAddAdAccount: (name: string) => void;
  onRemoveAdAccount: (name: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error') => void;
  // Controlled mode: when provided, the panel does not load or own the launches list.
  launches?: ProductLaunch[];
  loading?: boolean;
  onLaunchesChange?: (launches: ProductLaunch[]) => void;
  onRefresh?: () => void;
}

export default function ProductLaunchPanel({
  adAccounts,
  analyses,
  aiContainer,
  onAddAdAccount,
  onRemoveAdAccount,
  onShowToast,
  launches: externalLaunches,
  loading: externalLoading,
  onLaunchesChange,
  onRefresh
}: ProductLaunchPanelProps) {
  const isControlled = externalLaunches !== undefined;

  const [internalLaunches, setInternalLaunches] = useState<ProductLaunch[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);

  const launches = isControlled ? externalLaunches : internalLaunches;
  const loading = isControlled ? (externalLoading ?? false) : internalLoading;

  const setLaunches = useCallback((valueOrUpdater: React.SetStateAction<ProductLaunch[]>) => {
    if (isControlled) {
      const next = typeof valueOrUpdater === 'function'
        ? (valueOrUpdater as (prev: ProductLaunch[]) => ProductLaunch[])(launches)
        : valueOrUpdater;
      onLaunchesChange?.(next);
    } else {
      setInternalLaunches(valueOrUpdater);
    }
  }, [isControlled, launches, onLaunchesChange]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<LaunchStatus | ''>('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [adAccountFilter, setAdAccountFilter] = useState<string>('');
  const [showAdAccountConfig, setShowAdAccountConfig] = useState(false);
  const [newAdAccountName, setNewAdAccountName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);
  const [deleteItemConfirm, setDeleteItemConfirm] = useState<{ stageId: string; itemId: string } | null>(null);

  // AI generation state
  const [generatingLaunchId, setGeneratingLaunchId] = useState<number | null>(null);
  const [aiProgress, setAiProgress] = useState<{ stage: LaunchAiStage; message: string; progress: number } | null>(null);
  const [aiModal, setAiModal] = useState<{ launch: ProductLaunch; initialStage: LaunchAiStage } | null>(null);
  const [aiService, setAiService] = useState<LaunchAiService | null>(null);
  const [imageGenModal, setImageGenModal] = useState<{
    mode: 'single' | 'batch';
    launch: ProductLaunch;
    stage: LaunchAiStage;
    items: LaunchStageItem[];
  } | null>(null);
  const [imageGenService, setImageGenService] = useState<ImageGenerationService | null>(null);
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null);

  useEffect(() => {
    let mounted = true;
    aiContainer.configRepository.load().then(config => {
      if (!mounted) return;
      setAiConfig(config);
      Promise.all([
        aiContainer.createProvider(),
        aiContainer.createImageProvider()
      ]).then(([provider, imageProvider]) => {
        if (mounted) {
          setAiService(new LaunchAiService(provider));
          setImageGenService(new ImageGenerationService(imageProvider));
        }
      });
    });
    return () => { mounted = false; };
  }, [aiContainer]);

  const textProviderOptions = useMemo(() =>
    aiConfig ? buildTextProviderOptions(aiConfig) : [],
    [aiConfig]
  );

  const imageProviderOptions = useMemo(() =>
    aiConfig ? buildImageProviderOptions(aiConfig) : [],
    [aiConfig]
  );

  const handleTextProviderChange = useCallback(async (value: string) => {
    if (!aiConfig) return;
    const next = { ...aiConfig, selectedTextProvider: value as AiProviderId };
    await aiContainer.configRepository.save(next);
    setAiConfig(next);
    // Recreate the text AI service so the new provider is used immediately.
    const provider = await aiContainer.createProvider();
    setAiService(new LaunchAiService(provider));
  }, [aiConfig, aiContainer]);

  const handleImageProviderChange = useCallback(async (value: string) => {
    if (!aiConfig) return;
    const next = { ...aiConfig, selectedImageProvider: value as AiImageProviderId };
    await aiContainer.configRepository.save(next);
    setAiConfig(next);
    // Recreate the image AI service so the new provider is used immediately.
    const imageProvider = await aiContainer.createImageProvider();
    setImageGenService(new ImageGenerationService(imageProvider));
  }, [aiConfig, aiContainer]);

  // Load launches (only in uncontrolled mode)
  const loadLaunches = useCallback(async () => {
    if (isControlled) {
      onRefresh?.();
      return;
    }

    setInternalLoading(true);
    try {
      // Normalize stage ordering (ad-copy insertion) on every uncontrolled load.
      const data = await loadLaunchesWithMigration();
      setInternalLaunches(data);
    } catch (err) {
      console.error('Error loading launches:', err);
    } finally {
      setInternalLoading(false);
    }
  }, [isControlled, onRefresh]);

  useEffect(() => {
    if (!isControlled) {
      loadLaunches();
    }
  }, [isControlled, loadLaunches]);

  // Filter launches
  const filteredLaunches = useMemo(() => {
    return launches.filter(l => {
      const matchSearch = l.productName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter ? l.status === statusFilter : true;
      const matchAdAccount = adAccountFilter ? l.adAccount === adAccountFilter : true;
      return matchSearch && matchStatus && matchAdAccount;
    });
  }, [launches, searchTerm, statusFilter, adAccountFilter]);

  // Toggle item completion
  const handleToggleItem = useCallback(async (stageId: string, itemId: string) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;

    const updatedStages = launch.stages.map(stage => {
      if (stage.id !== stageId) return stage;
      const updatedItems = stage.items.map(item => {
        if (item.id !== itemId) return item;
        const nowCompleting = !item.completed;
        return {
          ...item,
          completed: nowCompleting
        };
      });
      const allDone = updatedItems.every(i => i.completed);
      return { ...stage, items: updatedItems, completed: allDone };
    });

    let updated = { ...launch, stages: updatedStages, totalCost: calcTotalCost(updatedStages) };

    // Log the action
    const item = launch.stages.find(s => s.id === stageId)?.items.find(i => i.id === itemId);
    const wasCompleted = launch.stages.find(s => s.id === stageId)?.items.find(i => i.id === itemId)?.completed;
    if (item) {
      updated = addLogEntry(updated, wasCompleted ? 'Item desmarcado' : 'Item completado', `${item.description}`);
    }

    // If stage just got completed, log it
    const stageJustCompleted = !launch.stages.find(s => s.id === stageId)?.completed && updatedStages.find(s => s.id === stageId)?.completed;
    if (stageJustCompleted) {
      const stageName = launch.stages.find(s => s.id === stageId)?.name || '';
      updated = addLogEntry(updated, 'Etapa completada', stageName);
    }

    // If all stages completed, auto-launch
    if (updatedStages.every(s => s.completed)) {
      updated = { ...updated, status: 'lanzado', launchDate: nowISO() };
      updated = addLogEntry(updated, '🚀 Producto lanzado automáticamente', 'Todas las etapas completadas');
    }

    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, expandedId, setLaunches]);

  // Update item (edit desc, cost, notes)
  const handleUpdateItem = useCallback(async (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;

    const updatedStages = launch.stages.map(stage => {
      if (stage.id !== stageId) return stage;
      const itemExists = stage.items.some(item => item.id === itemId);
      let updatedItems: LaunchStageItem[];
      if (!itemExists) {
        // New item — add it to the array
        updatedItems = [...stage.items, updates as LaunchStageItem];
      } else {
        updatedItems = stage.items.map(item => {
          if (item.id !== itemId) return item;

          // Handling new item creation (empty desc → set desc)
          if (updates.description !== undefined && item.description === '' && updates.description === '') {
            return item;
          }

          return { ...item, ...updates };
        });
      }
      return { ...stage, items: updatedItems };
    });

    const updated = { ...launch, stages: updatedStages, totalCost: calcTotalCost(updatedStages) };
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, expandedId, setLaunches]);

  // Delete item
  const handleDeleteItem = useCallback(async (stageId: string, itemId: string) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;
    const updatedStages = launch.stages.map(stage => {
      if (stage.id !== stageId) return stage;
      const updatedItems = stage.items.filter(item => item.id !== itemId);
      const allDone = updatedItems.length > 0 && updatedItems.every(i => i.completed);
      return { ...stage, items: updatedItems, completed: allDone };
    });
    const deletedItem = launch.stages.find(s => s.id === stageId)?.items.find(i => i.id === itemId);
    let updated = { ...launch, stages: updatedStages, totalCost: calcTotalCost(updatedStages) };
    updated = addLogEntry(updated, 'Item eliminado', deletedItem?.description || '');
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, expandedId, setLaunches]);

  const handleRequestDeleteItem = useCallback((stageId: string, itemId: string) => {
    setDeleteItemConfirm({ stageId, itemId });
  }, []);

  const handleConfirmDeleteItem = useCallback(() => {
    if (!deleteItemConfirm) return;
    handleDeleteItem(deleteItemConfirm.stageId, deleteItemConfirm.itemId);
    setDeleteItemConfirm(null);
  }, [deleteItemConfirm, handleDeleteItem]);

  // Update stage (deadline, assignee)
  const handleUpdateStage = useCallback(async (stageId: string, updates: Partial<LaunchStage>) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;

    const updatedStages = launch.stages.map(stage => {
      if (stage.id !== stageId) return stage;
      return { ...stage, ...updates };
    });

    const updated = { ...launch, stages: updatedStages };
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, expandedId, setLaunches]);

  // Expanded launch
  const expandedLaunch = useMemo(() => launches.find(l => l.id === expandedId), [launches, expandedId]);

  // Resolve analysis for a launch
  const getAnalysisForLaunch = useCallback((launch: ProductLaunch): Partial<Analysis> | null => {
    const analysis = analyses.find(a => a.id === launch.analysisId);
    return analysis || null;
  }, [analyses]);

  // Update launch-level fields from the naming stage editor
  const handleUpdateLaunch = useCallback(async (launchId: number, updates: Partial<ProductLaunch>) => {
    const launch = launches.find(l => l.id === launchId);
    if (!launch) return;

    const updatedLaunch = { ...launch, ...updates };
    const chosenName = updatedLaunch.chosenName?.trim() ?? '';
    const chosenPromise = updatedLaunch.chosenPromise?.trim() ?? '';
    const namingCompleted = !!chosenName && !!chosenPromise;

    const updatedStages = updatedLaunch.stages.map(stage => {
      if (stage.type !== 'naming') return stage;

      if (namingCompleted) {
        const acceptedItem: LaunchStageItem = {
          id: generateId(),
          description: `${chosenName} - ${chosenPromise}`,
          completed: true,
          source: 'ai'
        };
        return { ...stage, items: [acceptedItem], completed: true };
      }

      return { ...stage, completed: namingCompleted };
    });

    let updated = { ...updatedLaunch, stages: updatedStages, totalCost: calcTotalCost(updatedStages) };
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));

    // Trigger ADN Visual automatically after naming is accepted if not already generated.
    if (namingCompleted && !updated.visualIdentity && aiService) {
      const analysis = getAnalysisForLaunch(updated);
      if (analysis) {
        setGeneratingLaunchId(updated.id);
        setAiProgress({ stage: 'naming', message: 'Generando ADN Visual...', progress: 0 });

        try {
          const visualIdentity = await aiService.generateVisualIdentity(updated, analysis, (subProgress, message) => {
            setAiProgress({ stage: 'naming', message, progress: subProgress });
          });

          updated = { ...updated, visualIdentity };
          updated = addLogEntry(updated, 'Identidad visual generada');

          await saveLaunch(updated);
          setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
          onShowToast?.('Identidad visual generada correctamente');
        } catch (err: any) {
          onShowToast?.(err.message || 'Error al generar la identidad visual', 'error');
        } finally {
          setGeneratingLaunchId(null);
          setAiProgress(null);
        }
      }
    }
  }, [launches, setLaunches, aiService, getAnalysisForLaunch, onShowToast]);

  // Change launch status
  const handleChangeStatus = useCallback(async (newStatus: LaunchStatus) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;

    const statusLabels: Record<LaunchStatus, string> = {
      en_desarrollo: 'Reanudado',
      pausado: 'Pausado',
      lanzado: '🚀 Lanzado',
      cancelado: 'Cancelado'
    };

    let updated = { ...launch, status: newStatus };
    if (newStatus === 'lanzado') {
      updated.launchDate = nowISO();
    } else if (newStatus === 'en_desarrollo' || newStatus === 'pausado') {
      updated.launchDate = undefined;
    }
    updated = addLogEntry(updated, `Estado cambiado: ${statusLabels[newStatus]}`);
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, expandedId, setLaunches]);

  // Delete launch
  const handleDeleteLaunch = useCallback(async (id: number) => {
    await deleteLaunch(id);
    setLaunches(prev => prev.filter(l => l.id !== id));
    if (expandedId === id) setExpandedId(null);
    setShowDeleteConfirm(null);
  }, [expandedId, launches, setLaunches]);

  // Update adAccount for a launch
  const handleUpdateAdAccount = useCallback(async (launchId: number, adAccount: string) => {
    const launch = launches.find(l => l.id === launchId);
    if (!launch) return;
    const updated = { ...launch, adAccount };
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === launchId ? updated : l));
  }, [launches, setLaunches]);

  /**
   * Regenerate a single piece of the studio (one asset angle, one cover, or
   * one landing section). Cheaper than a full studio regeneration and
   * preserves edits in other stages.
   */
  const handleRegeneratePiece = useCallback(
    async (launch: ProductLaunch, piece: { type: 'asset' | 'cover' | 'landing'; index: number }) => {
      if (!aiService) {
        onShowToast?.('Servicio de IA no disponible', 'error');
        return;
      }
      const analysis = getAnalysisForLaunch(launch);
      if (!analysis) {
        onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
        return;
      }

      setGeneratingLaunchId(launch.id);
      setAiProgress({
        stage: 'naming',
        message: `Regenerando pieza ${piece.type}[${piece.index}]...`,
        progress: 0,
      });

      try {
        const patch = await aiService.regeneratePiece(launch, analysis, piece, (subProgress, message) => {
          setAiProgress({ stage: 'naming', message, progress: subProgress });
        });
        const updated: ProductLaunch = applyStudioPatch(launch, patch);

        await saveLaunch(updated);
        setLaunches((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        onShowToast?.('Pieza regenerada correctamente');
      } catch (err: any) {
        onShowToast?.(err.message || 'Error al regenerar la pieza', 'error');
      } finally {
        setGeneratingLaunchId(null);
        setAiProgress(null);
      }
    },
    [aiService, getAnalysisForLaunch, onShowToast, setLaunches]
  );

  // Four-stage pipeline handlers
  const handleGenerateMarketStudy = useCallback(async (launch: ProductLaunch) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage: 'mercado', message: 'Generando Estudio de Mercado...', progress: 0 });

    try {
      const { content, insight } = await aiService.generateMarketStudy(launch, analysis, (subProgress, message) => {
        setAiProgress({ stage: 'mercado', message, progress: subProgress });
      });

      let updated = applyMarketInsightToLaunch(launch, insight);
      updated = {
        ...updated,
        aiResults: {
          ...(updated.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
          mercado: marketInsightToContent(insight, launch.productName),
        },
      };
      updated = addLogEntry(updated, 'IA generada: Estudio de Mercado', 'mercado');

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.('Estudio de Mercado generado correctamente');
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, aiConfig, getAnalysisForLaunch, onShowToast, setLaunches]);

  const handleGenerateNaming = useCallback(async (launch: ProductLaunch) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage: 'naming', message: 'Generando Naming & Promesa...', progress: 0 });

    try {
      const options = await aiService.generateNaming(launch, analysis, (subProgress, message) => {
        setAiProgress({ stage: 'naming', message, progress: subProgress });
      });

      let updated = applyNamingOptionsToLaunch(launch, options);
      const aiContent = options.map((opt, i) => `${i + 1}. ${opt.name} - ${opt.promise}${opt.rationale ? `\n${opt.rationale}` : ''}`).join('\n\n');
      updated = {
        ...updated,
        aiResults: {
          ...(updated.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
          naming: aiContent,
        },
      };
      updated = addLogEntry(updated, 'IA generada: Naming & Promesa', 'naming');

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.('Opciones de naming generadas. Elegí una para continuar.');
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, aiConfig, getAnalysisForLaunch, onShowToast, setLaunches]);

  const handleGenerateAssets = useCallback(async (launch: ProductLaunch) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage: 'assets', message: 'Generando Assets Creativos...', progress: 0 });

    try {
      const items = await aiService.generateAssets(launch, analysis, (subProgress, message) => {
        setAiProgress({ stage: 'assets', message, progress: subProgress });
      });

      let updated = applyAssetsToLaunch(launch, items);
      const aiContent = items.map(item => item.aiContent || item.description).join('\n\n---\n\n');
      updated = {
        ...updated,
        aiResults: {
          ...(updated.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
          assets: aiContent,
        },
      };
      // Ensure each asset item only stores its own aiContent, not the full stage content.
      updated = {
        ...updated,
        stages: updated.stages.map(stage =>
          stage.type !== 'assets'
            ? stage
            : {
                ...stage,
                items: stage.items.map(item =>
                  item.source === 'ai'
                    ? {
                        ...item,
                        aiContent:
                          items.find(
                            generated =>
                              generated.description === item.description
                          )?.aiContent || item.aiContent,
                      }
                    : item
                ),
              }
        ),
      };
      updated = addLogEntry(updated, 'IA generada: Assets Creativos', 'assets');

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.('Assets Creativos generados correctamente');
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, aiConfig, getAnalysisForLaunch, onShowToast, setLaunches]);

  const handleGenerateCopy = useCallback(async (launch: ProductLaunch) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage: 'copy', message: 'Generando Ad Copy...', progress: 0 });

    try {
      const items = await aiService.generateCopy(launch, analysis, (subProgress, message) => {
        setAiProgress({ stage: 'copy', message, progress: subProgress });
      });

      let updated = applyCopyToLaunch(launch, items);
      const aiContent = items.map(item => item.aiContent || item.description).join('\n\n---\n\n');
      updated = {
        ...updated,
        aiResults: {
          ...(updated.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
          copy: aiContent,
        },
      };
      // Ensure each copy item only stores its own aiContent, not the full stage content.
      updated = {
        ...updated,
        stages: updated.stages.map(stage =>
          stage.type !== 'copy'
            ? stage
            : {
                ...stage,
                items: stage.items.map(item =>
                  item.source === 'ai'
                    ? {
                        ...item,
                        aiContent:
                          items.find(
                            generated =>
                              generated.description === item.description
                          )?.aiContent || item.aiContent,
                      }
                    : item
                ),
              }
        ),
      };
      updated = addLogEntry(updated, 'IA generada: Ad Copy', 'copy');

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.('Ad Copy generado correctamente');
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, aiConfig, getAnalysisForLaunch, onShowToast, setLaunches]);

  const handleGenerateLanding = useCallback(async (launch: ProductLaunch) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage: 'landing', message: 'Generando Landing Page...', progress: 0 });

    try {
      const items = await aiService.generateLanding(launch, analysis, (subProgress, message) => {
        setAiProgress({ stage: 'landing', message, progress: subProgress });
      });

      let updated = applyLandingToLaunch(launch, items);
      const aiContent = items.map(item => item.aiContent || item.description).join('\n\n---\n\n');
      updated = {
        ...updated,
        aiResults: {
          ...(updated.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
          landing: aiContent,
        },
      };
      // Ensure each landing item only stores its own aiContent, not the full stage content.
      updated = {
        ...updated,
        stages: updated.stages.map(stage =>
          stage.type !== 'landing'
            ? stage
            : {
                ...stage,
                items: stage.items.map(item =>
                  item.source === 'ai'
                    ? {
                        ...item,
                        aiContent:
                          items.find(
                            generated =>
                              generated.description === item.description
                          )?.aiContent || item.aiContent,
                      }
                    : item
                ),
              }
        ),
      };
      updated = addLogEntry(updated, 'IA generada: Landing Page', 'landing');

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.('Landing Page generada correctamente');
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, aiConfig, getAnalysisForLaunch, onShowToast, setLaunches]);

  const handleGenerateCovers = useCallback(async (launch: ProductLaunch) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage: 'covers', message: 'Generando Covers...', progress: 0 });

    try {
      const covers = await aiService.generateCovers(launch, analysis, (subProgress, message) => {
        setAiProgress({ stage: 'covers', message, progress: subProgress });
      });

      console.log('[ProductLaunch] generated covers:', covers.map(c => ({ angle: c.angle, imagePrompt: c.imagePrompt, imagePromptEn: c.imagePromptEn })));

      let updated = applyCoversToLaunch(launch, covers);
      const aiContent = covers.map(cover => {
        const item = coversToItems([cover])[0];
        return item.aiContent || item.description;
      }).join('\n\n---\n\n');
      updated = {
        ...updated,
        aiResults: {
          ...(updated.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
          covers: aiContent,
        },
      };
      // Ensure each cover item only stores its own aiContent, not the full stage content.
      // Match by normalized angle name because default items use "Cover - [Ángulo]" while
      // generated specs use just "[Ángulo]".
      const generatedCoverItems = covers.map(cover => coversToItems([cover])[0]);
      updated = {
        ...updated,
        stages: updated.stages.map(stage =>
          stage.type !== 'covers'
            ? stage
            : {
                ...stage,
                items: stage.items.map(item => {
                  if (item.source !== 'ai') return item;
                  const itemTitle = normalizeTitle(item.description);
                  const generated = generatedCoverItems.find(g => {
                    const gTitle = normalizeTitle(g.description);
                    return gTitle === itemTitle || itemTitle.includes(gTitle) || gTitle.includes(itemTitle);
                  });
                  return generated
                    ? {
                        ...item,
                        aiContent: generated.aiContent || item.aiContent,
                        imagePrompt: generated.imagePrompt,
                        imagePromptEn: generated.imagePromptEn,
                      }
                    : item;
                }),
              }
        ),
      };
      updated = addLogEntry(updated, 'IA generada: Covers', 'covers');

      const finalCoversStage = updated.stages.find(s => s.type === 'covers');
      console.log('[ProductLaunch] saved covers stage items:', finalCoversStage?.items.map(i => ({
        id: i.id,
        description: i.description,
        source: i.source,
        imagePrompt: i.imagePrompt,
        imagePromptEn: i.imagePromptEn,
        aiContentPreview: i.aiContent?.slice(0, 100),
      })));

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.('Covers generados correctamente');
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, aiConfig, getAnalysisForLaunch, onShowToast, setLaunches]);

  const handleGeneratePipelineStage = useCallback(async (launch: ProductLaunch, stage: LaunchAiStage) => {
    switch (stage) {
      case 'mercado':
        return handleGenerateMarketStudy(launch);
      case 'naming':
        return handleGenerateNaming(launch);
      case 'assets':
        return handleGenerateAssets(launch);
      case 'copy':
        return handleGenerateCopy(launch);
      case 'landing':
        return handleGenerateLanding(launch);
      case 'covers':
        return handleGenerateCovers(launch);
    }
  }, [handleGenerateMarketStudy, handleGenerateNaming, handleGenerateAssets, handleGenerateCopy, handleGenerateLanding, handleGenerateCovers]);

  // Generate a single AI item inside a stage
  const handleGenerateStageItem = useCallback(async (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => {
    if (!aiService) {
      onShowToast?.('Servicio de IA no disponible', 'error');
      return;
    }
    if (aiConfig && !isTextProviderConfigured(aiConfig, aiConfig.selectedTextProvider)) {
      onShowToast?.('El proveedor de IA de texto seleccionado no está configurado', 'error');
      return;
    }
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) {
      onShowToast?.('No se encontró el análisis asociado al lanzamiento', 'error');
      return;
    }

    setGeneratingLaunchId(launch.id);
    setAiProgress({ stage, message: `Generando ${item.description}...`, progress: 0 });

    try {
      const content = await aiService.generateStageItem(stage, item, launch, analysis, (subProgress, message) => {
        setAiProgress({ stage, message, progress: subProgress });
      });

      let updated = applySingleAiResultToStage(launch, stage, content, item.id);
      updated = addLogEntry(updated, `IA generada: ${STAGE_LABELS[stage]} — ${item.description}`, stage);

      await saveLaunch(updated);
      setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
      onShowToast?.(`${item.description} generado correctamente`);
    } catch (err: any) {
      onShowToast?.(err.message || 'Error al generar con IA', 'error');
    } finally {
      setGeneratingLaunchId(null);
      setAiProgress(null);
    }
  }, [aiService, getAnalysisForLaunch, launches, onShowToast, setLaunches]);

  // Open results modal
  const handleOpenAiResults = useCallback((launch: ProductLaunch, initialStage: LaunchAiStage = 'mercado') => {
    setAiModal({ launch, initialStage });
  }, []);

  // Open image generation modal - BATCH mode (all items)
  const handleGenerateImage = useCallback((launch: ProductLaunch, stage: LaunchAiStage) => {
    if (!imageGenService) {
      onShowToast?.('Servicio de generación de imágenes no disponible', 'error');
      return;
    }
    const stageObj = launch.stages.find(s => s.type === stage);
    const items = stageObj?.items.filter(i => i.description) ?? [];
    console.log('[ProductLaunch] opening batch image modal for stage', stage, 'with items:', items.map(i => ({
      id: i.id,
      description: i.description,
      imagePrompt: i.imagePrompt,
      imagePromptEn: i.imagePromptEn,
      aiContentPreview: i.aiContent?.slice(0, 100),
    })));
    if (items.length === 0) {
      onShowToast?.('No hay items con descripción para generar imágenes', 'error');
      return;
    }
    setImageGenModal({ mode: 'batch', launch, stage, items });
  }, [imageGenService, onShowToast]);

  // Open image generation modal - SINGLE mode (one item)
  const handleGenerateImageItem = useCallback((launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => {
    console.log('[ProductLaunch] opening single image modal for item:', {
      id: item.id,
      description: item.description,
      imagePrompt: item.imagePrompt,
      imagePromptEn: item.imagePromptEn,
      aiContentPreview: item.aiContent?.slice(0, 100),
    });
    setImageGenModal({ mode: 'single', launch, stage, items: [item] });
  }, []);

  // Handle image generation confirmation
  const handleImageConfirm = useCallback(async (results: Array<{ itemId: string; imageDataUrl: string }>) => {
    const launch = launches.find(l => l.id === imageGenModal?.launch.id);
    if (!launch || !imageGenModal) return;

    let updated = { ...launch };
    const updatedStages = launch.stages.map(stage => {
      if (stage.type !== imageGenModal.stage) return stage;
      const updatedItems = stage.items.map(item => {
        const result = results.find(r => r.itemId === item.id);
        if (!result) return item;
        return { ...item, imageUrl: result.imageDataUrl };
      });
      return { ...stage, items: updatedItems };
    });
    updated = { ...updated, stages: updatedStages };

    const stageLabel = STAGE_LABELS[imageGenModal.stage];
    const count = results.length;
    updated = addLogEntry(updated, `Imágenes generadas: ${stageLabel}`, `${count} imagen(es) generada(s) con IA`);

    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
    setImageGenModal(null);
    onShowToast?.(`${count} imagen(es) generada(s) correctamente`);
  }, [imageGenModal, launches, onShowToast, setLaunches]);

  // Save edited AI content from modal
  const handleSaveAiContent = useCallback(async (launch: ProductLaunch, stage: LaunchAiStage, content: string) => {
    const results: AiGeneratedContent = {
      ...(launch.aiResults || { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' }),
      [stage]: content
    };

    let updated: ProductLaunch = { ...launch, aiResults: results };
    updated = applyAiResultToStage(updated, stage, content);

    if (stage === 'mercado') {
      updated = { ...updated, marketInsight: parseMarketInsight(content) };
    }

    updated = addLogEntry(updated, `Resultado IA actualizado: ${STAGE_LABELS[stage]}`, stage);

    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
    setAiModal(prev => (prev && prev.launch.id === launch.id ? { ...prev, launch: updated } : prev));
    onShowToast?.('Cambios guardados');
  }, [launches, onShowToast, setLaunches]);

  // Regenerate single stage from modal
  const handleRegenerateAiContent = useCallback(async (launch: ProductLaunch, stage: LaunchAiStage): Promise<string> => {
    if (!aiService) throw new Error('Servicio de IA no disponible');
    const analysis = getAnalysisForLaunch(launch);
    if (!analysis) throw new Error('No se encontró el análisis asociado al lanzamiento');

    const content = await aiService.generateStage(stage, launch, analysis);
    return content;
  }, [aiService, getAnalysisForLaunch]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Buscar productName en desarrollo..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none transition-all"
          />
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <CustomSelect
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as LaunchStatus | '')}
            placeholder="Todos los statuss"
            options={[
              { value: '', label: 'Todos los estados' },
              { value: 'en_desarrollo', label: '🟡 En Desarrollo' },
              { value: 'pausado', label: '🔵 Pausado' },
              { value: 'lanzado', label: '🚀 Lanzado' },
              { value: 'cancelado', label: '❌ Cancelado' }
            ]}
            className="flex-1 md:flex-none md:min-w-[160px]"
          />
          <div className="flex items-center gap-1">
            <CustomSelect
              value={adAccountFilter}
              onChange={(v) => setAdAccountFilter(v)}
              placeholder="Todas las cuentas"
              options={[
                { value: '', label: 'Todas las cuentas' },
                ...adAccounts.map(a => ({ value: a, label: a }))
              ]}
              className="flex-1 md:flex-none md:min-w-[160px]"
            />
            <button
              onClick={() => setShowAdAccountConfig(!showAdAccountConfig)}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                showAdAccountConfig
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
              }`}
              title="Gestionar cuentas publicitarias"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
          {aiConfig && (
            <>
              {/* Provider selection is global and persisted in LocalStorage.
                  Disabled providers are visible but not selectable. */}
              <div className="hidden md:block w-px h-6 bg-zinc-200 dark:bg-zinc-800 mx-1" />
              <div className="flex items-center gap-1">
                <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 hidden lg:block">IA Texto</label>
                <CustomSelect
                  value={aiConfig.selectedTextProvider}
                  onChange={handleTextProviderChange}
                  options={textProviderOptions}
                  placeholder="IA Texto"
                  className="flex-1 md:flex-none md:min-w-[100px]"
                />
              </div>
              <div className="flex items-center gap-1">
                <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 hidden lg:block">IA Imágenes</label>
                <CustomSelect
                  value={aiConfig.selectedImageProvider}
                  onChange={handleImageProviderChange}
                  options={imageProviderOptions}
                  placeholder="IA Imágenes"
                  className="flex-1 md:flex-none md:min-w-[100px]"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── INLINE AD ACCOUNT CONFIG PANEL ── */}
      {showAdAccountConfig && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">Cuentas Publicitarias</h4>
              <button
                onClick={() => setShowAdAccountConfig(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newAdAccountName}
                onChange={e => setNewAdAccountName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && newAdAccountName.trim()) {
                    onAddAdAccount(newAdAccountName.trim());
                    setNewAdAccountName('');
                  }
                  if (e.key === 'Escape') {
                    setNewAdAccountName('');
                    setShowAdAccountConfig(false);
                  }
                }}
                placeholder="Nombre de la cuenta..."
                className="flex-1 px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs focus:outline-none"
              />
              <button
                onClick={() => {
                  if (newAdAccountName.trim()) {
                    onAddAdAccount(newAdAccountName.trim());
                    setNewAdAccountName('');
                  }
                }}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Agregar
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5">
              {adAccounts.map(acc => (
                <div key={acc} className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-950 p-2 rounded-xl border border-zinc-100 dark:border-zinc-800/80">
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{acc}</span>
                  <button
                    onClick={() => onRemoveAdAccount(acc)}
                    className="p-1 hover:bg-rose-100/50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg transition cursor-pointer"
                    title="Quitar cuenta"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredLaunches.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-12 shadow-sm text-center">
          <Rocket className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
          <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
            {launches.length === 0
              ? 'No hay productNames en desarrollo. Ve al Historial y selecciona "Iniciar Desarrollo" en un productName analizado.'
              : 'No se encontraron productNames con los filtros actuales.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLaunches.map(launch => (
            <div key={launch.id}>
              {/* Card */}
              <div
                className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-visible transition-all hover:shadow-md cursor-pointer ${expandedId === launch.id ? 'ring-2 ring-indigo-400 dark:ring-indigo-600' : ''}`}
                onClick={() => setExpandedId(expandedId === launch.id ? null : launch.id)}
              >
                {/* Card header */}
                <div className="p-4 md:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[launch.status].dot}`} />
                        <h3 className="font-bold text-sm text-zinc-800 dark:text-zinc-200 truncate">{launch.productName}</h3>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${STATUS_CONFIG[launch.status].bg} ${STATUS_CONFIG[launch.status].text}`}>
                          {STATUS_CONFIG[launch.status].label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-[10px] text-zinc-400">
                        <span>🎯 Progreso: {calcTotalProgress(launch.stages)}%</span>
                        <span>💰 {formatCurrency(calcTotalCost(launch.stages), launch.country)}</span>
                        <span>📅 Inicio: {formatDate(launch.startDate)}</span>
                        {launch.launchDate && (
                          <span>🏁 Fin: {formatDate(launch.launchDate)}</span>
                        )}
                        {launch.launchDate && (
                          <span>⏱ {formatDuration(launch.startDate, launch.launchDate)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-lg font-black text-zinc-700 dark:text-zinc-300">{calcTotalProgress(launch.stages)}%</div>
                        <ProgressBar progress={calcTotalProgress(launch.stages)} />
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleOpenAiResults(launch, 'mercado'); }}
                        disabled={generatingLaunchId === launch.id}
                        className="px-3 py-1.5 text-[10px] font-bold text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-700 transition flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Eye className="w-3 h-3" />
                        Resultados IA
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(launch.id); }}
                        className="px-3 py-1.5 text-[10px] font-bold text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Eliminar
                      </button>
                    </div>
                  </div>
                  {generatingLaunchId === launch.id && aiProgress && (
                    <div className="px-4 pb-3 md:px-5 md:pb-4" onClick={e => e.stopPropagation()}>
                      <LaunchAiProgress
                        stage={aiProgress.stage}
                        message={aiProgress.message}
                        progress={aiProgress.progress}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded detail */}
              <AnimatePresence>
                {expandedId === launch.id && expandedLaunch && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-5 space-y-4 shadow-sm mt-2">
                      {/* Meta info */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-[10px]">
                        <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-3">
                          <span className="text-zinc-400 block">Tienda</span>
                          <span className="font-bold text-zinc-700 dark:text-zinc-300">{expandedLaunch.store || '—'}</span>
                        </div>
                        <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-3">
                          <span className="text-zinc-400 block">Campaign Name</span>
                          <span className="font-bold text-zinc-700 dark:text-zinc-300">{expandedLaunch.campaignName || '—'}</span>
                        </div>
                        <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-3 relative">
                          <span className="text-zinc-400 block">Ad Account</span>
                          <CustomSelect
                            value={expandedLaunch.adAccount}
                            onChange={(val) => handleUpdateAdAccount(expandedLaunch.id, val)}
                            placeholder="Seleccionar cuenta..."
                            options={adAccounts.map(a => ({ value: a, label: a }))}
                            className="w-full -mx-1"
                          />
                        </div>
                        <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-3">
                          <span className="text-zinc-400 block">Ejecutor</span>
                          <span className="font-bold text-zinc-700 dark:text-zinc-300">{expandedLaunch.assignee || '—'}</span>
                        </div>
                        <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-3">
                          <span className="text-zinc-400 block">Costo Total</span>
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(calcTotalCost(expandedLaunch.stages), expandedLaunch.country)}</span>
                        </div>
                      </div>

                      {/* Overall progress */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 shrink-0">Progreso general</span>
                        <div className="flex-1">
                          <ProgressBar progress={calcTotalProgress(expandedLaunch.stages)} />
                        </div>
                        <span className="text-xs font-black text-zinc-700 dark:text-zinc-300">{calcTotalProgress(expandedLaunch.stages)}%</span>
                      </div>

                      {/* Stages */}
                      <div className="space-y-2">
                        {[...expandedLaunch.stages]
                          .sort((a, b) => a.order - b.order)
                          .map(stage => (
                            <StageSection
                              key={stage.id}
                              stage={stage}
                              launch={expandedLaunch}
                              analysis={getAnalysisForLaunch(expandedLaunch)}
                              aiService={aiService ?? undefined}
                              onToggleItem={handleToggleItem}
                              onUpdateItem={handleUpdateItem}
                              onDeleteItem={handleRequestDeleteItem}
                              onUpdateStage={handleUpdateStage}
                              onUpdateLaunch={handleUpdateLaunch}
                              onGenerateAi={handleGeneratePipelineStage}
                              onGenerateAiItem={handleGenerateStageItem}
                              onOpenAiResults={handleOpenAiResults}
                               onGenerateImage={handleGenerateImage}
                               onGenerateImageItem={(item) => handleGenerateImageItem(expandedLaunch, stage.type as LaunchAiStage, item)}
                               onShowToast={onShowToast}
                               isGenerating={generatingLaunchId === expandedLaunch.id}
                            />
                          ))
                        }
                      </div>

                      {/* Activity log */}
                      <ActivityLog log={expandedLaunch.log} />

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                        {expandedLaunch.status === 'en_desarrollo' && (
                          <button onClick={() => handleChangeStatus('pausado')} className="px-3 py-1.5 text-[10px] font-bold bg-blue-50 dark:bg-blue-950/25 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition flex items-center gap-1 cursor-pointer">
                            <Pause className="w-3 h-3" />
                            Pausar
                          </button>
                        )}
                        {expandedLaunch.status === 'pausado' && (
                          <button onClick={() => handleChangeStatus('en_desarrollo')} className="px-3 py-1.5 text-[10px] font-bold bg-amber-50 dark:bg-amber-950/25 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/40 transition flex items-center gap-1 cursor-pointer">
                            <Play className="w-3 h-3" />
                            Reanudar
                          </button>
                        )}
                        {(expandedLaunch.status === 'en_desarrollo' || expandedLaunch.status === 'pausado') && (
                          <button onClick={() => handleChangeStatus('lanzado')} className="px-3 py-1.5 text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/25 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition flex items-center gap-1 cursor-pointer">
                            <Flag className="w-3 h-3" />
                            Marcar como Lanzado
                          </button>
                        )}
                        {expandedLaunch.status !== 'cancelado' && (
                          <button onClick={() => handleChangeStatus('cancelado')} className="px-3 py-1.5 text-[10px] font-bold bg-rose-50 dark:bg-rose-950/25 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/40 transition flex items-center gap-1 cursor-pointer">
                            <XCircle className="w-3 h-3" />
                            Cancelar
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(expandedLaunch.id); }}
                          className="px-3 py-1.5 text-[10px] font-bold text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer ml-auto"
                        >
                          <Trash2 className="w-3 h-3" />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}

      {/* AI Results Modal */}
      <AnimatePresence>
        {aiModal && (
          <LaunchAiModal
            launch={aiModal.launch}
            initialStage={aiModal.initialStage}
            onClose={() => setAiModal(null)}
            onSave={(stage, content) => handleSaveAiContent(aiModal.launch, stage, content)}
            onRegenerate={stage => handleRegenerateAiContent(aiModal.launch, stage)}
          />
        )}
      </AnimatePresence>

      {/* Image Generation Modal */}
      <AnimatePresence>
        {imageGenModal && (
          <ImageGenerationModal
            isOpen={!!imageGenModal}
            onClose={() => setImageGenModal(null)}
            mode={imageGenModal.mode}
            items={imageGenModal.items}
            stage={imageGenModal.stage}
            analysis={getAnalysisForLaunch(imageGenModal.launch)}
            marketInsight={imageGenModal.launch.marketInsight}
            chosenName={imageGenModal.launch.chosenName}
            chosenPromise={imageGenModal.launch.chosenPromise}
            imageService={imageGenService!}
            onConfirm={handleImageConfirm}
            launch={imageGenModal.launch}
          />
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(null)}
              className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 top-1/4 md:top-1/3 md:max-w-md mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">Eliminar Desarrollo</h4>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                ¿Estás seguro de eliminar este desarrollo? Se perderá todo el progreso registrado.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer">
                  Cancelar
                </button>
                <button onClick={() => handleDeleteLaunch(showDeleteConfirm)} className="px-4 py-2 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition cursor-pointer">
                  Eliminar
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Delete item confirmation */}
      <AnimatePresence>
        {deleteItemConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteItemConfirm(null)}
              className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 top-1/4 md:top-1/3 md:max-w-md mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">Eliminar Substage</h4>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                ¿Estás seguro de eliminar este substage? Esta acción no se puede deshacer.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setDeleteItemConfirm(null)} className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer">
                  Cancelar
                </button>
                <button onClick={handleConfirmDeleteItem} className="px-4 py-2 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition cursor-pointer">
                  Eliminar
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
