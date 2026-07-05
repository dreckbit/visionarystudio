import { useCallback, useEffect, useState, SetStateAction } from 'react';
import {
  Analysis,
  ProductLaunch,
  LAUNCH_STAGES
} from '@/types';
import {
  getLaunches,
  saveLaunch,
  deleteLaunch,
  getLaunchByAnalysisId,
  getNextLaunchId
} from '@/db';
import { migrateLegacyAiResults, loadLaunchesWithMigration } from '@/application/ai/studioMigration';

export interface CreateLaunchOptions {
  stockVerified: boolean;
  supplierConfirmed: boolean;
}

const CHECKLIST_ITEM_DESCRIPTIONS = ['Voz en off grabada', 'Música seleccionada'];

export function useLaunches(autoLoad = true) {
  const [launches, setLaunches] = useState<ProductLaunch[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLaunches = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Migrate stage ordering (ad-copy insertion) and legacy aiResults on
      // every load. Both helpers are idempotent and safe to run repeatedly.
      const migratedStages = await loadLaunchesWithMigration();
      const migrated = migratedStages.map((launch) => migrateLegacyAiResults(launch));
      setLaunches(migrated);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al cargar lanzamientos';
      setError(message);
      console.error('Error loading launches:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoLoad) {
      refreshLaunches();
    }
  }, [autoLoad, refreshLaunches]);

  const updateLaunches = useCallback((value: SetStateAction<ProductLaunch[]>) => {
    setLaunches(value);
  }, []);

  const createLaunchFromAnalysis = useCallback(async (
    analysis: Analysis,
    options: CreateLaunchOptions
  ): Promise<ProductLaunch> => {
    const existingLaunch = await getLaunchByAnalysisId(analysis.id || 0);
    if (existingLaunch) {
      throw new Error('Este producto ya está en desarrollo');
    }

    const newId = await getNextLaunchId();
    const now = new Date().toISOString();

    const launch: ProductLaunch = {
      id: newId,
      productName: analysis.productName,
      analysisId: analysis.id || 0,
      store: analysis.store || '',
      campaignName: analysis.campaignName || '',
      adAccount: '',
      assignee: analysis.developer || '',
      startDate: now,
      status: 'en_desarrollo',
      stages: LAUNCH_STAGES.map(stageDef => ({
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
        assignee: stageDef.order === 0 ? (analysis.developer || '') : undefined
      })),
      totalCost: 0,
      country: analysis.country || 'Colombia',
      stockVerified: options.stockVerified,
      supplierConfirmed: options.supplierConfirmed,
      log: [{
        date: now,
        action: 'Producto enviado a desarrollo',
        detail: `Desde análisis "${analysis.productName}"`
      }]
    };

    await saveLaunch(launch);
    await refreshLaunches();

    return launch;
  }, [refreshLaunches]);

  const deleteLaunchById = useCallback(async (id: number) => {
    await deleteLaunch(id);
    await refreshLaunches();
  }, [refreshLaunches]);

  const updateLaunch = useCallback(async (launch: ProductLaunch) => {
    await saveLaunch(launch);
    setLaunches(prev => prev.map(l => (l.id === launch.id ? launch : l)));
  }, []);

  return {
    launches,
    isLoading,
    error,
    refreshLaunches,
    updateLaunches,
    createLaunchFromAnalysis,
    deleteLaunchById,
    updateLaunch
  };
}
