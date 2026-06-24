import React from 'react';
import { PlusCircle, Trash2, Save } from 'lucide-react';

interface ActionBarProps {
  isEditing: boolean;
  isSubmitting: boolean;
  onNew: () => void;
  onDelete?: () => void;
  onSave: () => void;
}

export const ActionBar = React.memo<ActionBarProps>(function ActionBar({
  isEditing,
  isSubmitting,
  onNew,
  onDelete,
  onSave,
}) {
  return (
    <div className="sticky bottom-4 z-20 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 shadow-xl flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onNew}
          disabled={isSubmitting}
          className="px-4 py-2.5 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-400 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <PlusCircle className="w-4 h-4" />
          Nuevo
        </button>

        {isEditing && (
          <button
            type="button"
            onClick={onDelete}
            disabled={isSubmitting}
            className="px-4 py-2.5 bg-rose-50/50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            Eliminar
          </button>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-70"
      >
        <Save className="w-4 h-4" />
        {isEditing ? 'Actualizar Análisis' : 'Guardar Análisis'}
      </button>
    </div>
  );
});
