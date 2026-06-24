import React, { ChangeEvent } from 'react';
import { Search, Download, FileUp, Trash2 } from 'lucide-react';
import CustomSelect from '@/components/CustomSelect';

export interface HistoryToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  filterCollection: string;
  onFilterCollectionChange: (value: string) => void;
  filterVerdict: string;
  onFilterVerdictChange: (value: string) => void;
  collections: string[];
  onExportAll: () => void;
  onImport: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}

export const HistoryToolbar: React.FC<HistoryToolbarProps> = ({
  searchTerm,
  onSearchChange,
  filterCollection,
  onFilterCollectionChange,
  filterVerdict,
  onFilterVerdictChange,
  collections,
  onExportAll,
  onImport,
  onClear,
}) => {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="relative w-full md:w-80">
        <input
          type="text"
          placeholder="Buscar producto por nombre..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none transition-all"
        />
        <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
      </div>

      <div className="flex flex-wrap gap-2 w-full md:w-auto">
        <CustomSelect
          value={filterCollection}
          onChange={onFilterCollectionChange}
          placeholder="Todas las colecciones"
          options={[
            { value: '', label: 'Todas las colecciones' },
            ...collections.map((c) => ({ value: c, label: c })),
          ]}
          className="flex-1 md:flex-none md:min-w-[180px]"
        />

        <CustomSelect
          value={filterVerdict}
          onChange={onFilterVerdictChange}
          placeholder="Todos los veredictos"
          options={[
            { value: '', label: 'Todos los veredictos' },
            { value: 'Testeo fijo', label: '✅ Testeo fijo' },
            { value: 'Alta posibilidad de testeo', label: '⚠️ Alta posibilidad' },
            { value: 'No se debería testear', label: '❌ No se debería testear' },
          ]}
          className="flex-1 md:flex-none md:min-w-[180px]"
        />
      </div>

      <div className="flex gap-2 w-full md:w-auto border-t md:border-t-0 border-zinc-100 dark:border-zinc-800 pt-3 md:pt-0">
        <button
          onClick={onExportAll}
          className="px-3 py-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold rounded-xl text-zinc-700 dark:text-zinc-300 transition-all flex items-center gap-1.5 flex-1 md:flex-none cursor-pointer"
          title="Exportar base completa a archivo JSON"
        >
          <Download className="w-3.5 h-3.5" />
          JSON
        </button>

        <label className="px-3 py-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold rounded-xl text-zinc-700 dark:text-zinc-300 transition-all flex items-center gap-1.5 cursor-pointer justify-center flex-1 md:flex-none">
          <FileUp className="w-3.5 h-3.5" />
          Importar
          <input type="file" accept=".json" onChange={onImport} className="hidden" />
        </label>

        <button
          onClick={onClear}
          className="px-3 py-2 border border-rose-200 dark:border-rose-950 bg-rose-50/50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 flex-1 md:flex-none cursor-pointer"
          title="Eliminar todos los registros de la app"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Vaciar
        </button>
      </div>
    </div>
  );
};
