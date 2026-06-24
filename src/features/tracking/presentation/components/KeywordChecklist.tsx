import React from 'react';
import { ListTodo, Plus, Trash2 } from 'lucide-react';
import { KeywordTrackingEntry } from '@/types';

export interface KeywordChecklistProps {
  keywords: KeywordTrackingEntry[];
  newKeywordText: string;
  onNewKeywordTextChange: (value: string) => void;
  onAddKeyword: (e?: React.FormEvent) => void;
  onToggleKeyword: (id: string) => void;
  onDeleteKeyword: (id: string) => void;
  onResetKeywordsToday: () => void;
}

export const KeywordChecklist: React.FC<KeywordChecklistProps> = ({
  keywords,
  newKeywordText,
  onNewKeywordTextChange,
  onAddKeyword,
  onToggleKeyword,
  onDeleteKeyword,
  onResetKeywordsToday,
}) => {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 bg-transparent">
        <div className="flex items-center gap-2">
          <ListTodo className="w-5 h-5 text-indigo-500" />
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Keywords del Día
          </h3>
        </div>
        {keywords.length > 0 && (
          <button
            onClick={onResetKeywordsToday}
            className="text-[10px] uppercase font-extrabold text-zinc-500 hover:text-indigo-650 dark:hover:text-indigo-400 border border-zinc-200 dark:border-zinc-805 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
            title="Desmarcar todas las palabras para un nuevo día"
          >
            Reiniciar
          </button>
        )}
      </div>

      <p className="text-xs text-zinc-400 leading-relaxed text-left">
        Usa esta lista para tachar las palabras clave de búsqueda que normalmente usas al revisar el mercado durante el día.
      </p>

      {/* QUICK ADD KEYWORD FORM */}
      <form onSubmit={onAddKeyword} className="flex gap-2">
        <input
          type="text"
          placeholder="Nueva palabra clave..."
          value={newKeywordText}
          onChange={e => onNewKeywordTextChange(e.target.value)}
          maxLength={40}
          className="flex-1 px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-semibold"
        />
        <button
          type="submit"
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      {/* KEYWORDS LIST */}
      <div className="space-y-1.5 max-h-72 overflow-y-auto scrollbar-thin pr-1 bg-transparent">
        {keywords.map(kw => (
          <div
            key={kw.id}
            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
              kw.used
                ? 'bg-zinc-50/50 dark:bg-zinc-950/20 border-zinc-150 dark:border-zinc-850/50 opacity-60'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50/30'
            }`}
          >
            <label className="flex items-center gap-2.5 flex-1 cursor-pointer select-none bg-transparent">
              <input
                type="checkbox"
                checked={kw.used}
                onChange={() => onToggleKeyword(kw.id)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 cursor-pointer"
              />
              <span
                className={`text-xs font-semibold ${
                  kw.used
                    ? 'line-through text-zinc-400 font-normal'
                    : 'text-zinc-750 dark:text-zinc-205'
                }`}
              >
                {kw.text}
              </span>
            </label>
            <button
              onClick={() => onDeleteKeyword(kw.id)}
              className="text-zinc-400 hover:text-rose-500 p-1 rounded-lg transition cursor-pointer"
              title="Eliminar palabra"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {keywords.length === 0 && (
          <div className="py-8 text-center text-zinc-400 text-xs font-semibold uppercase tracking-wider border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl bg-transparent">
            Sin palabras clave registradas
          </div>
        )}
      </div>
    </div>
  );
};
