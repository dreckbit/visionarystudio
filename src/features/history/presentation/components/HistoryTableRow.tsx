import React from 'react';
import { Eye, Edit, Rocket } from 'lucide-react';
import { Analysis } from '@/types';
import { getCategoryTheme } from '@/utils/categoryTheme';
import { sanitizeImageUrl } from '@/utils/sanitize';
import { formatCurrency } from '@/utils/calculator';

export interface HistoryTableRowProps {
  product: Analysis;
  onView: (product: Analysis) => void;
  onEdit: (id: number) => void;
  onLaunch: (product: Analysis) => void;
}

export const HistoryTableRow: React.FC<HistoryTableRowProps> = ({
  product,
  onView,
  onEdit,
  onLaunch,
}) => {
  const cardTheme = getCategoryTheme(product.category);

  return (
    <tr className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
      <td className="py-3 px-4">
        <div className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden flex items-center justify-center">
          {sanitizeImageUrl(product.photo) ? (
            <img
              src={sanitizeImageUrl(product.photo)}
              className="w-full h-full object-cover"
              alt="minipreview"
            />
          ) : (
            <span className="text-zinc-300 dark:text-zinc-650 font-semibold">📷</span>
          )}
        </div>
      </td>

      <td className="py-3 px-4">
        <span className="font-bold text-zinc-800 dark:text-zinc-200 block text-sm">
          {product.productName}
        </span>
        <span className="text-zinc-400 font-medium text-[10px]">
          Creado {new Date(product.createdAt || '').toLocaleDateString('es-ES')}
        </span>
      </td>

      <td className="py-3 px-4 text-center font-bold">
        <span
          style={{ stroke: cardTheme.accentHex }}
          className={`inline-block w-7 h-7 leading-7 text-center rounded-full font-black text-xs ${cardTheme.bg} ${cardTheme.text}`}
        >
          {product.score}
        </span>
      </td>

      <td className="py-3 px-4">
        <span
          className={`inline-block px-2 py-0.5 rounded-full font-bold text-[8px] uppercase tracking-wider whitespace-nowrap ${cardTheme.badge}`}
        >
          {product.category}
        </span>
      </td>

      <td className="py-3 px-4 text-zinc-500 font-bold">
        {product.collection || '—'}
      </td>

      <td className="py-3 px-4 text-right font-black text-indigo-600 dark:text-indigo-400">
        {product.sellPrice ? formatCurrency(product.sellPrice, 'Colombia') : '—'}
      </td>

      <td className="py-3 px-4">
        <div className="flex items-center justify-center gap-1">
          <button
            onClick={() => onView(product)}
            className="p-1 px-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-zinc-600 dark:text-zinc-300 font-bold transition flex items-center gap-1 cursor-pointer"
            title="Ver detalles completos en panel de lectura"
          >
            <Eye className="w-3.5 h-3.5" />
            Ver
          </button>

          <button
            onClick={() => onEdit(product.id || 0)}
            className="p-1 px-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-indigo-600 dark:text-indigo-400 font-bold transition flex items-center gap-1 cursor-pointer"
            title="Cargar análisis al formulario de edición"
          >
            <Edit className="w-3.5 h-3.5" />
            Editar
          </button>
          <button
            onClick={() => onLaunch(product)}
            className="p-1 px-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-amber-600 dark:text-amber-400 font-bold transition flex items-center gap-1 cursor-pointer"
            title="Enviar a desarrollo"
          >
            <Rocket className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
};
