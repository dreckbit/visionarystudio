import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Rocket } from 'lucide-react';

import { Analysis } from '@/types';
import { AppContainer } from '@/infrastructure/container';
import ProductLaunchPanel from '@/components/ProductLaunch';

import { useLaunches } from './useLaunches';

export interface LaunchManagerProps {
  activeTab?: 'analysis' | 'calculator' | 'products' | 'tracking' | 'launch';
  analyses: Analysis[];
  adAccounts: string[];
  aiContainer: AppContainer;
  onAddAdAccount: (name: string) => void;
  onRemoveAdAccount: (name: string) => void;
  onShowToast: (message: string, type?: 'success' | 'error') => void;
  pendingStartAnalysis?: Analysis | null;
  onPendingStartResolved?: () => void;
}

export default function LaunchManager({
  activeTab,
  analyses,
  adAccounts,
  aiContainer,
  onAddAdAccount,
  onRemoveAdAccount,
  onShowToast,
  pendingStartAnalysis,
  onPendingStartResolved
}: LaunchManagerProps) {
  const isActive = activeTab === 'launch';

  const {
    launches,
    isLoading,
    refreshLaunches,
    updateLaunches,
    createLaunchFromAnalysis
  } = useLaunches(isActive);

  const [showStartDialog, setShowStartDialog] = useState(false);
  const [stockVerified, setStockVerified] = useState(false);
  const [supplierConfirmed, setSupplierConfirmed] = useState(false);

  useEffect(() => {
    if (pendingStartAnalysis) {
      setStockVerified(false);
      setSupplierConfirmed(false);
      setShowStartDialog(true);
    } else {
      setShowStartDialog(false);
    }
  }, [pendingStartAnalysis]);

  const handleConfirmStartLaunch = async () => {
    if (!pendingStartAnalysis) return;

    try {
      await createLaunchFromAnalysis(pendingStartAnalysis, {
        stockVerified,
        supplierConfirmed
      });

      onShowToast(`"${pendingStartAnalysis.productName}" enviado a desarrollo 🚀`);
      setShowStartDialog(false);
      onPendingStartResolved?.();
    } catch (err: any) {
      onShowToast(err.message || 'Error al iniciar desarrollo', 'error');

      if (err.message === 'Este producto ya está en desarrollo') {
        setShowStartDialog(false);
        onPendingStartResolved?.();
      }
    }
  };

  const handleCancelStartLaunch = () => {
    setShowStartDialog(false);
    onPendingStartResolved?.();
  };

  return (
    <div>
      {isActive && (
        <ProductLaunchPanel
          adAccounts={adAccounts}
          analyses={analyses}
          aiContainer={aiContainer}
          onAddAdAccount={onAddAdAccount}
          onRemoveAdAccount={onRemoveAdAccount}
          onShowToast={onShowToast}
          launches={launches}
          loading={isLoading}
          onLaunchesChange={updateLaunches}
          onRefresh={refreshLaunches}
        />
      )}

      <AnimatePresence>
        {showStartDialog && pendingStartAnalysis && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={handleCancelStartLaunch}
              className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 top-1/4 md:top-1/3 md:max-w-md mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <Rocket className="w-5 h-5 text-amber-500" />
                <h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Iniciar Desarrollo
                </h4>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Antes de pasar{' '}
                <span className="font-bold text-zinc-700 dark:text-zinc-300">
                  {pendingStartAnalysis.productName}
                </span>{' '}
                a desarrollo, confirmá:
              </p>
              <div className="space-y-3">
                <label className="flex items-center gap-3 px-3 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={stockVerified}
                    onChange={e => setStockVerified(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Stock/producto verificado — existencias reales confirmadas
                  </span>
                </label>
                <label className="flex items-center gap-3 px-3 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={supplierConfirmed}
                    onChange={e => setSupplierConfirmed(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Proveedor confirmado — respondió y tiene disponibilidad
                  </span>
                </label>
              </div>
              <p className="text-[10px] text-zinc-400 italic">
                Se crearán las etapas de desarrollo con los valores de tienda, ad account y ejecutor del análisis.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleCancelStartLaunch}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmStartLaunch}
                  disabled={!stockVerified || !supplierConfirmed}
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-500 rounded-xl hover:bg-amber-600 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  Iniciar Desarrollo
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
