import React from 'react';
import { Analysis } from '@/types';
import { HistoryTableRow } from './HistoryTableRow';

export interface HistoryTableProps {
  products: Analysis[];
  onView: (product: Analysis) => void;
  onEdit: (id: number) => void;
  onLaunch: (product: Analysis) => void;
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  products,
  onView,
  onEdit,
  onLaunch,
}) => {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 text-zinc-400 font-bold text-xs uppercase tracking-wider">
              <th className="py-3 px-4 w-12">Foto</th>
              <th className="py-3 px-4">Producto</th>
              <th className="py-3 px-4 text-center w-16">Score</th>
              <th className="py-3 px-4">Veredicto Criterio</th>
              <th className="py-3 px-4">Colección</th>
              <th className="py-3 px-4 text-right">Monto Real</th>
              <th className="py-3 px-4 text-center w-28">Controles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs font-medium">
            {products.map((product) => (
              <HistoryTableRow
                key={product.id}
                product={product}
                onView={onView}
                onEdit={onEdit}
                onLaunch={onLaunch}
              />
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 px-4 text-center text-zinc-400 font-medium">
                  No tienes productos grabados de momento. Comienza creando un análisis nuevo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
