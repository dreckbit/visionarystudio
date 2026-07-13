import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Rocket,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  Check,
  Circle,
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
  Coins,
  ClipboardEdit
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
  AssetCostType
} from '../types';
import { getLaunches, saveLaunch, deleteLaunch } from '../db';
import CustomSelect from './CustomSelect';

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
  if (stage.order === 0) return false;
  return launch.stages.some(s => s.order < stage.order && !s.completed);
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
}> = ({
  item,
  stageId,
  launch,
  onToggle,
  onUpdateItem,
  onDeleteItem,
  blocked,
  autoEdit
}) => {
  const [expanded, setExpanded] = useState(false);
  const [editingDesc, setEditingDesc] = useState(autoEdit || !item.description);
  const [descValue, setDescValue] = useState(item.description);
  const [showCostPopover, setShowCostPopover] = useState(false);
  const [costType, setCostType] = useState<AssetCostType>(item.costType || 'cop');
  const [costValue, setCostValue] = useState(item.costLabel || '');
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

  return (
    <div className={`border rounded-xl transition-all ${expanded ? 'bg-zinc-50/80 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700' : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/20'}`}>
      <div
        className={`flex items-center gap-2 py-2 px-2 rounded-xl cursor-pointer ${blocked ? 'opacity-60' : ''}`}
        onClick={() => !editingDesc && setExpanded(!expanded)}
      >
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

        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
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

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="px-2 pb-3 pt-1 space-y-3" onClick={e => e.stopPropagation()}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="md:col-span-2">
                  <label htmlFor={`scene-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Scene</label>
                  <textarea
                    id={`scene-${item.id}`}
                    value={item.scene || ''}
                    onChange={e => onUpdateItem(stageId, item.id, { scene: e.target.value })}
                    rows={calculateRows(item.scene || '', 2, 10)}
                    className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                    placeholder="Descripción visual: fondo, producto, cámara, duración..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor={`sampleContext-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Sample Context</label>
                  <textarea
                    id={`sampleContext-${item.id}`}
                    value={item.sampleContext || ''}
                    onChange={e => onUpdateItem(stageId, item.id, { sampleContext: e.target.value })}
                    rows={calculateRows(item.sampleContext || '', 2, 8)}
                    className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                    placeholder="Contexto premium para el locutor: tono, emoción, estilo..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor={`script-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Guión (voz en off)</label>
                  <textarea
                    id={`script-${item.id}`}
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
  );
};

const MarketStudyItemRow: React.FC<{
  item: LaunchStageItem;
  stageId: string;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  blocked: boolean;
}> = ({ item, stageId, onToggle, onUpdateItem, blocked }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`border rounded-xl transition-all ${expanded ? 'bg-zinc-50/80 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700' : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/20'}`}>
      <div
        className={`flex items-center gap-2 py-2 px-2 rounded-xl cursor-pointer ${blocked ? 'opacity-60' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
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

        <div className="flex-1 min-w-0">
          <span className={`text-xs font-medium truncate ${item.completed ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
            {item.description}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          )}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="px-2 pb-3 pt-1 space-y-2" onClick={e => e.stopPropagation()}>
              <label htmlFor={`market-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Contenido del estudio</label>
              <textarea
                id={`market-${item.id}`}
                value={item.aiContent || ''}
                onChange={e => onUpdateItem(stageId, item.id, { aiContent: e.target.value })}
                rows={calculateRows(item.aiContent || '', 6, 24)}
                className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y font-mono"
                placeholder="Estudio de mercado..."
              />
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
  const [expanded, setExpanded] = useState(false);
  const [editingDesc, setEditingDesc] = useState(autoEdit || !item.description);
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
      <div
        className={`flex items-center gap-2 py-2 px-2 rounded-xl cursor-pointer ${blocked ? 'opacity-60' : ''}`}
        onClick={() => !editingDesc && setExpanded(!expanded)}
      >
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

        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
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
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  blocked: boolean;
  autoEdit?: boolean;
}> = ({
  item,
  stageId,
  stageType,
  launch,
  onToggle,
  onUpdateItem,
  onDeleteItem,
  blocked,
  autoEdit
}) => {
  const [editing, setEditing] = useState<'desc' | 'cost' | 'notes' | null>(
    autoEdit ? 'desc' : null
  );
  const [editValue, setEditValue] = useState(autoEdit ? '' : '');
  const [showProduction, setShowProduction] = useState(false);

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

  return (
    <>
      <div className={`flex items-start gap-2 py-1.5 px-2 rounded-lg transition-colors ${item.completed ? 'bg-zinc-50/50 dark:bg-zinc-800/20' : ''} ${blocked ? 'opacity-60' : ''}`}>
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

          <div className="flex items-center gap-2 mt-0.5">
            {item.cost ? (
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">💰 {formatCurrency(item.cost, launch.country)}</span>
            ) : null}
            {item.notes ? (
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 italic truncate max-w-[150px]">{item.notes}</span>
            ) : null}
          </div>
        </div>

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
                <label htmlFor={`scene-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Scene</label>
                <textarea
                  id={`scene-${item.id}`}
                  value={item.scene || ''}
                  onChange={e => onUpdateItem(stageId, item.id, { scene: e.target.value })}
                  rows={calculateRows(item.scene || '', 2, 10)}
                  className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                  placeholder="Descripción visual: fondo, producto, cámara, duración..."
                />
              </div>
              <div>
                <label htmlFor={`sampleContext-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Sample Context</label>
                <textarea
                  id={`sampleContext-${item.id}`}
                  value={item.sampleContext || ''}
                  onChange={e => onUpdateItem(stageId, item.id, { sampleContext: e.target.value })}
                  rows={calculateRows(item.sampleContext || '', 2, 8)}
                  className="w-full text-[11px] px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400 overflow-y-auto resize-y"
                  placeholder="Contexto premium para el locutor: tono, emoción, estilo..."
                />
              </div>
              <div>
                <label htmlFor={`script-${item.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Guión (voz en off)</label>
                <textarea
                  id={`script-${item.id}`}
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
    </>
  );
};

const NamingCard: React.FC<{
  launch: ProductLaunch;
  stage: LaunchStage;
  disabled?: boolean;
  onUpdateLaunch: (launchId: number, updates: Partial<ProductLaunch>) => void;
}> = ({ launch, stage, disabled, onUpdateLaunch }) => {
  const [chosenName, setChosenName] = useState(launch.chosenName || '');
  const [chosenPromise, setChosenPromise] = useState(launch.chosenPromise || '');

  const isAccepted = !!launch.chosenName?.trim() && !!launch.chosenPromise?.trim();

  const handleAccept = () => {
    const name = chosenName.trim();
    const promise = chosenPromise.trim();
    if (!name || !promise) return;
    onUpdateLaunch(launch.id, { chosenName: name, chosenPromise: promise });
  };

  return (
    <div className="px-2 pb-2 space-y-3">
      {isAccepted && (
        <div className="p-2 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block">
            Elegido
          </span>
          <span className="text-xs text-emerald-800 dark:text-emerald-300">
            {launch.chosenName} — {launch.chosenPromise}
          </span>
        </div>
      )}
      <div className="space-y-2">
        <div>
          <label htmlFor={`naming-name-${launch.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Nombre elegido</label>
          <input
            id={`naming-name-${launch.id}`}
            type="text"
            value={chosenName}
            onChange={e => setChosenName(e.target.value)}
            disabled={disabled}
            className="w-full text-xs px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400"
            placeholder="Ej: LaserTrack Pro™"
          />
        </div>
        <div>
          <label htmlFor={`naming-promise-${launch.id}`} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">Promesa del producto</label>
          <input
            id={`naming-promise-${launch.id}`}
            type="text"
            value={chosenPromise}
            onChange={e => setChosenPromise(e.target.value)}
            disabled={disabled}
            className="w-full text-xs px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-amber-400"
            placeholder="Ej: Cose recto sin esfuerzo"
          />
        </div>
      </div>
      <button
        onClick={handleAccept}
        disabled={disabled || !chosenName.trim() || !chosenPromise.trim()}
        className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 dark:disabled:bg-emerald-800 rounded-lg transition cursor-pointer select-none"
      >
        <Check className="w-3 h-3" />
        Aceptar
      </button>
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
            <span>Nuevo Ángulo de Venta</span>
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
  onToggleItem: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  onUpdateStage: (stageId: string, updates: Partial<LaunchStage>) => void;
  onUpdateLaunch?: (launchId: number, updates: Partial<ProductLaunch>) => void;
}> = ({
  stage,
  launch,
  onToggleItem,
  onUpdateItem,
  onDeleteItem,
  onUpdateStage,
  onUpdateLaunch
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
          {stage.deadline && (
            <span className="text-[10px] text-zinc-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(stage.deadline)}
            </span>
          )}
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
        </div>
      </div>

      <div className="px-3 pb-1">
        <ProgressBar progress={progress} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="px-3 pb-2 space-y-0.5">
              {blocked && (
                <div className="flex items-center gap-1.5 px-2 py-1.5 mb-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                  <Lock className="w-3 h-3 text-zinc-400" />
                  <span className="text-[10px] text-zinc-500 italic">Completa la etapa anterior para desbloquear</span>
                </div>
              )}

              {stage.type !== 'mercado' && (
                <div className="flex items-center gap-2 px-2 pb-1">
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

              {stage.type === 'naming' && onUpdateLaunch && (
                <NamingCard
                  launch={launch}
                  stage={stage}
                  disabled={blocked}
                  onUpdateLaunch={onUpdateLaunch}
                />
              )}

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
                        />
                      )
                    ) : stage.type === 'mercado' ? (
                      <MarketStudyItemRow
                        key={item.id}
                        item={item}
                        stageId={stage.id}
                        onToggle={onToggleItem}
                        onUpdateItem={onUpdateItem}
                        blocked={blocked}
                      />
                    ) : stage.type === 'copy' ? (
                      <AdCopyItemRow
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
                      <StageItemRow
                        key={item.id}
                        item={item}
                        stageId={stage.id}
                        stageType={stage.type}
                        launch={launch}
                        onToggle={onToggleItem}
                        onUpdateItem={onUpdateItem}
                        onDeleteItem={onDeleteItem}
                        blocked={blocked}
                        autoEdit={item.id === lastCreatedItemId}
                      />
                    )
                  )}
                </div>
              )}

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

const HIDDEN_LOG_ACTIONS = [
  'Imágenes generadas',
  'Identidad visual generada'
];

const ActivityLog: React.FC<{ log: LaunchLogEntry[] }> = ({ log }) => {
  const [expanded, setExpanded] = useState(false);
  const visibleLog = useMemo(() =>
    log.filter(entry => !HIDDEN_LOG_ACTIONS.some(action => entry.action.includes(action))),
  [log]);

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2 bg-zinc-50/50 dark:bg-zinc-900/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">Historial de Actividad</span>
          <span className="text-[10px] font-bold text-zinc-400 bg-zinc-200 dark:bg-zinc-700 px-1.5 py-0.5 rounded-full">{visibleLog.length}</span>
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
              {visibleLog.length === 0 ? (
                <p className="text-[10px] text-zinc-400 italic py-2 text-center">Sin actividad registrada</p>
              ) : (
                [...visibleLog].reverse().map((entry, i) => (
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
  onAddAdAccount: (name: string) => void;
  onRemoveAdAccount: (name: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error') => void;
  launches?: ProductLaunch[];
  loading?: boolean;
  onLaunchesChange?: (launches: ProductLaunch[]) => void;
  onRefresh?: () => void;
}

export default function ProductLaunchPanel({
  adAccounts,
  analyses,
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

  const loadLaunches = useCallback(async () => {
    if (isControlled) {
      onRefresh?.();
      return;
    }

    setInternalLoading(true);
    try {
      const data = await getLaunches();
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

  const filteredLaunches = useMemo(() => {
    return launches.filter(l => {
      const matchSearch = l.productName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter ? l.status === statusFilter : true;
      const matchAdAccount = adAccountFilter ? l.adAccount === adAccountFilter : true;
      return matchSearch && matchStatus && matchAdAccount;
    });
  }, [launches, searchTerm, statusFilter, adAccountFilter]);

  const handleToggleItem = useCallback(async (stageId: string, itemId: string) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;

    const updatedStages = launch.stages.map(stage => {
      if (stage.id !== stageId) return stage;
      const updatedItems = stage.items.map(item => {
        if (item.id !== itemId) return item;
        return { ...item, completed: !item.completed };
      });
      const allDone = updatedItems.every(i => i.completed);
      return { ...stage, items: updatedItems, completed: allDone };
    });

    let updated = { ...launch, stages: updatedStages, totalCost: calcTotalCost(updatedStages) };

    const item = launch.stages.find(s => s.id === stageId)?.items.find(i => i.id === itemId);
    const wasCompleted = item?.completed;
    if (item) {
      updated = addLogEntry(updated, wasCompleted ? 'Item desmarcado' : 'Item completado', item.description);
    }

    const stageJustCompleted = !launch.stages.find(s => s.id === stageId)?.completed && updatedStages.find(s => s.id === stageId)?.completed;
    if (stageJustCompleted) {
      const stageName = launch.stages.find(s => s.id === stageId)?.name || '';
      updated = addLogEntry(updated, 'Etapa completada', stageName);
    }

    if (updatedStages.every(s => s.completed)) {
      updated = { ...updated, status: 'lanzado', launchDate: nowISO() };
      updated = addLogEntry(updated, '🚀 Producto lanzado automáticamente', 'Todas las etapas completadas');
    }

    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, expandedId, setLaunches]);

  const handleUpdateItem = useCallback(async (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => {
    const launch = launches.find(l => l.id === expandedId);
    if (!launch) return;

    const updatedStages = launch.stages.map(stage => {
      if (stage.id !== stageId) return stage;
      const itemExists = stage.items.some(item => item.id === itemId);
      let updatedItems: LaunchStageItem[];
      if (!itemExists) {
        updatedItems = [...stage.items, updates as LaunchStageItem];
      } else {
        updatedItems = stage.items.map(item => {
          if (item.id !== itemId) return item;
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

  const expandedLaunch = useMemo(() => launches.find(l => l.id === expandedId), [launches, expandedId]);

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
        return {
          ...stage,
          items: [{ id: generateId(), description: `${chosenName} - ${chosenPromise}`, completed: true }],
          completed: true
        };
      }
      return { ...stage, items: [], completed: false };
    });

    let updated = { ...updatedLaunch, stages: updatedStages, totalCost: calcTotalCost(updatedStages) };
    if (namingCompleted) {
      updated = addLogEntry(updated, 'Naming aceptado', `${chosenName} - ${chosenPromise}`);
    }
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
  }, [launches, setLaunches]);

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

  const handleDeleteLaunch = useCallback(async (id: number) => {
    await deleteLaunch(id);
    setLaunches(prev => prev.filter(l => l.id !== id));
    if (expandedId === id) setExpandedId(null);
    setShowDeleteConfirm(null);
  }, [expandedId, setLaunches]);

  const handleUpdateAdAccount = useCallback(async (launchId: number, adAccount: string) => {
    const launch = launches.find(l => l.id === launchId);
    if (!launch) return;
    const updated = { ...launch, adAccount };
    await saveLaunch(updated);
    setLaunches(prev => prev.map(l => l.id === launchId ? updated : l));
  }, [launches, setLaunches]);

  return (
    <div className="space-y-6">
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
        </div>
      </div>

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
              <div
                className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-visible transition-all hover:shadow-md cursor-pointer ${expandedId === launch.id ? 'ring-2 ring-indigo-400 dark:ring-indigo-600' : ''}`}
                onClick={() => setExpandedId(expandedId === launch.id ? null : launch.id)}
              >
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
                        onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(launch.id); }}
                        className="px-3 py-1.5 text-[10px] font-bold text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {expandedId === launch.id && expandedLaunch && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-visible"
                  >
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-5 space-y-4 shadow-sm mt-2">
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

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 shrink-0">Progreso general</span>
                        <div className="flex-1">
                          <ProgressBar progress={calcTotalProgress(expandedLaunch.stages)} />
                        </div>
                        <span className="text-xs font-black text-zinc-700 dark:text-zinc-300">{calcTotalProgress(expandedLaunch.stages)}%</span>
                      </div>

                      <div className="space-y-2">
                        {[...expandedLaunch.stages]
                          .sort((a, b) => a.order - b.order)
                          .map(stage => (
                            <StageSection
                              key={stage.id}
                              stage={stage}
                              launch={expandedLaunch}
                              onToggleItem={handleToggleItem}
                              onUpdateItem={handleUpdateItem}
                              onDeleteItem={handleRequestDeleteItem}
                              onUpdateStage={handleUpdateStage}
                              onUpdateLaunch={handleUpdateLaunch}
                            />
                          ))}
                      </div>

                      <ActivityLog log={expandedLaunch.log} />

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
