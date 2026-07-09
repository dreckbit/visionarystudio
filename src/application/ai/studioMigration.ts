/**
 * Legacy migration: extract shared variables (`chosenName`, `chosenPromise`,
 * `marketInsight`) from the legacy per-stage `aiResults` strings into the
 * top-level launch fields.
 *
 * Important: we do NOT synthesize a full `UnifiedStudio` from the legacy
 * strings. The studio requires strict JSON (5 covers, 5 assets, 7 landing
 * sections) that the legacy markdown does not carry. Instead, we lift the
 * fields that ARE recoverable so the user does not lose their work, and
 * leave `launch.studio` undefined. The next unified studio generation will
 * populate it.
 *
 * The function is idempotent: running it twice has no effect, so it is safe
 * to call on every load.
 */

import {
  LAUNCH_STAGES,
  type AiGeneratedContent,
  type MarketInsight,
  type ProductLaunch,
  type LaunchStage,
} from '@/types';
import { namingResultToItems, parseMarketInsight } from './resultConverters';
import { getLaunches } from '@/db';

const EMPTY_INSIGHT: MarketInsight = {};

/**
 * Migrate a launch from the legacy per-stage `aiResults` shape into the
 * unified-studio-compatible shape. Returns the (possibly) updated launch.
 */
export function migrateLegacyAiResults(launch: ProductLaunch): ProductLaunch {
  // Idempotency: already migrated, or nothing to migrate.
  if (launch.studio !== undefined) return launch;
  if (!hasLegacyAiResults(launch.aiResults)) return launch;
  if (launch.log.some((entry) => entry.action === MIGRATION_LOG_ACTION)) {
    return launch;
  }

  const updates: Partial<ProductLaunch> = {};

  // 1. Lift market insight out of the legacy `mercado` string.
  if (launch.aiResults?.mercado) {
    const parsed = parseMarketInsight(launch.aiResults.mercado);
    const cleaned = cleanInsight(parsed);
    if (Object.keys(cleaned).length > 0) {
      updates.marketInsight = { ...launch.marketInsight, ...cleaned };
    }
  }

  // 2. Lift chosen name + promise out of the legacy `naming` string.
  if (launch.aiResults?.naming) {
    const { chosenName, chosenPromise } = extractChosenNameAndPromise(
      launch.aiResults.naming,
      launch
    );
    if (chosenName) updates.chosenName = chosenName;
    if (chosenPromise) updates.chosenPromise = chosenPromise;
  }

  // Nothing recoverable: do not touch the launch (rollback path).
  if (Object.keys(updates).length === 0) return launch;

  return {
    ...launch,
    ...updates,
    log: [
      ...launch.log,
      {
        date: new Date().toISOString(),
        action: MIGRATION_LOG_ACTION,
        detail:
          'Datos extraídos de aiResults legacy. Generá un estudio unificado para completar la migración.',
      },
    ],
  };
}

const MIGRATION_LOG_ACTION = 'Migración legacy';

function hasLegacyAiResults(
  aiResults: AiGeneratedContent | undefined
): boolean {
  if (!aiResults) return false;
  return Boolean(
    aiResults.naming ||
      aiResults.mercado ||
      aiResults.assets ||
      aiResults.covers ||
      aiResults.landing
  );
}

function cleanInsight(insight: MarketInsight): MarketInsight {
  const out: MarketInsight = {};
  for (const [key, value] of Object.entries(insight)) {
    if (typeof value === 'string' && value.trim().length > 0) {
      (out as Record<string, string>)[key] = value;
    }
  }
  return out;
}

/**
 * Extract the first valid `Name - Promise` line from the legacy naming
 * markdown. Falls back to "no update" if the line does not contain the
 * expected separator.
 */
function extractChosenNameAndPromise(
  content: string,
  launch: ProductLaunch
): { chosenName?: string; chosenPromise?: string } {
  const items = namingResultToItems(content);
  const first = items[0];
  if (!first) return {};

  const match = first.description.match(/^(.+?)\s*-\s*(.+)$/);
  if (!match) return {};

  const candidateName = match[1].trim();
  const candidatePromise = match[2].trim();

  // Only set fields that are not already set, to avoid clobbering
  // user-edited values that the legacy code may have persisted.
  return {
    chosenName: launch.chosenName || candidateName || undefined,
    chosenPromise: launch.chosenPromise || candidatePromise || undefined,
  };
}

export { EMPTY_INSIGHT as EMPTY_MARKET_INSIGHT };

/* ═══════════════════════════════════════════════════════
   STAGE MIGRATION (ad-copy stage insertion)
   ═══════════════════════════════════════════════════════ */

const COPY_STAGE_ORDER = 3;

/**
 * Insert the `copy` stage between `assets` and `covers` if it is missing.
 * Idempotent: if the stage already exists the launch is returned unchanged.
 * Preserves ids, completion, costs, notes, aiContent, aiResults and studio.
 */
export function migrateLaunchStages(launch: ProductLaunch): ProductLaunch {
  if (launch.stages.some(s => s.type === 'copy')) {
    return launch;
  }

  const newStages: LaunchStage[] = [];
  for (const stage of launch.stages) {
    if (stage.type === 'covers') {
      // Insert the canonical copy stage right before covers.
      const copyDef = LAUNCH_STAGES.find(s => s.type === 'copy')!;
      newStages.push({
        id: `stage-${copyDef.type}`,
        type: copyDef.type,
        name: copyDef.name,
        order: COPY_STAGE_ORDER,
        items: copyDef.defaultItems.map((item, i) => ({
          id: `item-${copyDef.type}-${i}`,
          description: item,
          completed: false,
        })),
        completed: false,
      });
    }

    const orderBump = stage.type === 'covers' || stage.order >= COPY_STAGE_ORDER ? 1 : 0;
    newStages.push({
      ...stage,
      order: stage.order + orderBump,
    });
  }

  return { ...launch, stages: newStages };
}

/**
 * Load all launches and normalize their stage pipeline. Safe to call on
 * every load; idempotent and pure aside from the IndexedDB read.
 */
export async function loadLaunchesWithMigration(): Promise<ProductLaunch[]> {
  const raw = await getLaunches();
  return raw.map(launch => migrateLaunchStages(launch));
}
