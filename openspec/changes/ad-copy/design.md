# Design: Ad Copy Stage

## Technical Approach

Insert a text-only `copy` stage between `assets` and `covers`. It owns five canonical angles, each with Meta and TikTok copy fields. `aiContent` stores the raw AI output; typed fields store editable copy. Regeneration overwrites both typed fields and raw content. Existing launches are migrated on every load via a single helper used by both data paths.

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Field storage | `metaCopy`/`tiktokCopy` typed fields + raw `aiContent` | Only raw markdown | Lets the UI edit platform copy while keeping the original AI output for "Ver resultado". |
| Regeneration behavior | Overwrite `metaCopy`, `tiktokCopy`, and `aiContent` for affected angles | Preserve TikTok across stage-level regen | Matches the updated spec: regeneration replaces the angle, not merges it. |
| Item mapping | Match by normalized canonical angle title | Replace all items | Keeps ids, completion, and order stable; generated fields overwrite typed ones. |
| Prompt format | Unified JSON `adCopy[]`; fallback markdown | Both markdown or both JSON | Unified prompt must be machine-parseable; per-stage prompt follows the existing markdown convention. |
| Default items | Bare canonical angle names | Prefixed names like assets/covers | Spec requires the canonical names for matching and display. |
| Blocking | `copy` blocks on `assets`; `covers` blocks on `copy` | No new blocking | Enforces the sequential pipeline order. |
| Migration path | Single `loadLaunchesWithMigration` helper used by `useLaunches` and `ProductLaunch.tsx` | Call in both files separately | Centralizes the idempotent migration while covering both controlled and uncontrolled panel modes. |
| Error handling | `copyResultToItems` returns `[]`; `validateAdCopy` returns discriminated errors | Silent partial results | Consistent with existing converters and validators. |
| Backward compatibility | Insert `copy` into `LAUNCH_STAGES` and migrate persisted launches | Feature flag | Copy is a required pipeline stage for all launches. |

## Data Flow

Per-stage path:

```
User clicks "Generar"
         │
         ▼
LaunchAiService.generateCopy / generateStageItem
         │
         ▼
loadPrompt('copy') ──► public/ai-prompts/ad-copy.md
         │
         ▼
AI returns markdown
         │
         ▼
copyResultToItems ──► LaunchStageItem[]
         │
         ▼
mergeAiItems(stage.items, generated, { stage: 'copy' })
         │
         ▼
saveLaunch(updated)
```

Unified-studio path:

```
generateStudio ──► parseAndValidateStudio ──► validateAdCopy
      │
      ▼
applyStudioToLaunch ──► fillStageFromStudio('copy') ──► studioAdCopyToItems
      │
      ▼
saveLaunch(updated)
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/types.ts` | Modify | Add `'copy'` to `LaunchStageType`/`LaunchAiStage`; insert `copy` at order 3 in `LAUNCH_STAGES` with bare canonical default items; extend `AiGeneratedContent`, `UnifiedStudio`, `LaunchStageItem`. |
| `src/application/ai/studioSchema.ts` | Modify | Add `validateAdCopy`; wire into `validateStudio`. |
| `public/ai-prompts/studio-completo.md` | Modify | Add `adCopy` JSON array after `assets`. |
| `public/ai-prompts/ad-copy.md` | Create | Fallback markdown prompt with `### 📝 Copy - {Angle}` sections. |
| `src/application/ai/promptLoaders.ts` | Modify | Add `copy: '/ai-prompts/ad-copy.md'` to `STAGE_TO_FILE`. |
| `src/application/ai/LaunchAiService.ts` | Modify | Add `'copy'` to `STAGES`, labels, progress math; add `generateCopy`; update `buildItemInstruction`; exclude images for copy. |
| `src/application/ai/resultConverters.ts` | Modify | Add `copyResultToItems`, `studioAdCopyToItems`; handle copy in `fillStageFromStudio`. |
| `src/components/ProductLaunch.tsx` | Modify | Add `AdCopyItemRow`; add `copy` branches to `isStageBlocked`, `resultToItems`, `applyAiResultToStage`, `handleGeneratePipelineStage`, `handleSaveAiContent`; add `handleGenerateCopy`. |
| `src/presentation/ai/LaunchAiModal.tsx` | Modify | Add `'copy'` to `LaunchAiStage` support, `SIDEBAR_SECTIONS`, `getInitialSelection`, `getStageItems`, `dropdownItems`, and views. |
| `src/application/ai/studioMigration.ts` | Modify | Add `migrateLaunchStages`. |
| `src/presentation/launches/useLaunches.ts` | Modify | Use `loadLaunchesWithMigration` instead of raw `getLaunches`. |
| `*.test.ts(x)` | Modify | Add converter, schema, service, component, and migration tests. |

## Interfaces / Contracts

```ts
export interface LaunchStageItem {
  // existing fields...
  metaCopy?: string;
  tiktokCopy?: string;
}

export interface StudioAdCopyAngle {
  angle: CoverAngle;
  metaCopy: string;
  tiktokCopy: string;
}

export interface UnifiedStudio {
  // existing fields...
  adCopy: StudioAdCopyAngle[];
}
```

`copyResultToItems(content: string): LaunchStageItem[]` returns `[]` on malformed markdown.

**Merge contract for copy**
- Stage-level and per-angle generation both overwrite `metaCopy`, `tiktokCopy`, and `aiContent` for the affected angle(s).
- `mergeAiItems` still preserves `id`, `completed`, `cost`, `notes`, and `itemType`.

**Blocking contract**
- `copy` is blocked until `assets` is completed.
- `covers` is blocked until `copy` is completed.

**Migration contract**
`migrateLaunchStages` is idempotent. It inserts `copy` at order `3` with the five bare canonical items, shifts `covers`/`landing`/`checkout`/`campaign` up by one, and preserves ids, completion, costs, notes, and AI content. It does not overwrite `aiResults` or `studio`.

## UI Component: AdCopyItemRow

Render copy rows inside `StageSection` for `stage.type === 'copy'`, reusing the expandable-row pattern from `AssetItemRow`.

```ts
interface AdCopyItemRowProps {
  item: LaunchStageItem;
  stageId: string;
  launch: ProductLaunch;
  blocked: boolean;
  onToggle: (stageId: string, itemId: string) => void;
  onUpdateItem: (stageId: string, itemId: string, updates: Partial<LaunchStageItem>) => void;
  onDeleteItem: (stageId: string, itemId: string) => void;
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
}
```

State:
- `expanded: boolean` — controls the textarea panel.
- `editingDesc: boolean` — inline description editing.
- `descValue: string` — local description input.

Handlers:
- `saveDesc()` — persists `description` if non-empty.
- Textarea `onChange` for Meta/TikTok — calls `onUpdateItem(stageId, item.id, { metaCopy: value })` / `{ tiktokCopy: value }`.
- Per-angle "Generar" button — calls `onGenerateAiItem(launch, 'copy', item)`.

Stage-level actions in `StageSection`:
- "Generar" calls `onGenerateAi(launch, 'copy')` and is disabled while `copy` is blocked.
- "Ver resultado" calls `onOpenAiResults(launch, 'copy')` and opens the existing generic markdown modal with the stage's raw `aiContent`.

## Pipeline Dispatch Points

Add `'copy'` to every dispatch point that currently handles `LaunchAiStage`:

- `LaunchAiService.STAGES` and progress math (`6` stages, `i * (100 / 6)`).
- `LaunchAiService.generateAll`, labels, and `generateCopy`.
- `LaunchAiService.buildItemInstruction`: `case 'copy': return `Generá ÚNICAMENTE el copy para el ángulo "${item.description}". Devolvé las secciones Meta y TikTok.`.
- `LaunchAiService.shouldIncludeImages`: return `false` for `copy`.
- `promptLoaders.STAGE_TO_FILE`: map `'copy'` to `/ai-prompts/ad-copy.md`.
- `ProductLaunch.resultToItems`: `case 'copy': return copyResultToItems(content);`.
- `ProductLaunch.applyAiResultToStage`: uses the generic `resultToItems` + `mergeAiItems` path.
- `ProductLaunch.handleGeneratePipelineStage`: `case 'copy': return handleGenerateCopy(launch);`.
- `ProductLaunch.handleSaveAiContent`: include `copy` in the `aiResults` spread and `applyAiResultToStage` call.
- `ProductLaunch.isStageBlocked`: add explicit branches for `copy` and update `covers`.
- `LaunchAiModal`: include `'copy'` in sidebar, dropdown, initial selection, and views.

## Prompt Contracts

**Unified studio JSON snippet** to insert into `public/ai-prompts/studio-completo.md` after `assets`:

```json
  "adCopy": [
    { "angle": "Beneficio Específico", "metaCopy": "<copy para feed/meta>", "tiktokCopy": "<copy para TikTok>" },
    { "angle": "Emocional", "metaCopy": "...", "tiktokCopy": "..." },
    { "angle": "Comparación", "metaCopy": "...", "tiktokCopy": "..." },
    { "angle": "Validación", "metaCopy": "...", "tiktokCopy": "..." },
    { "angle": "Testimonio", "metaCopy": "...", "tiktokCopy": "..." }
  ],
```

**Fallback prompt** `public/ai-prompts/ad-copy.md` structure:

```markdown
# Copy para Anuncios — {{productName}}

Contexto: ...

Generá 5 secciones, una por cada ángulo canónico, con este formato exacto:

### 📝 Copy - Beneficio Específico

**Meta:**
...

**TikTok:**
...

### 📝 Copy - Emocional
...
```

**Markdown parsed by `copyResultToItems`:**

```markdown
### 📝 Copy - Beneficio Específico

**Meta:**
Copy principal para feed y anuncios Meta.

**TikTok:**
Versión corta y orgánica para TikTok.
```

The parser splits by `/^### 📝 Copy\s+-\s+/m`, extracts `**Meta:**` and `**TikTok:**` blocks with `extractFieldBlock`, and stores the raw section in `aiContent`.

## Testing Strategy

Strict TDD sequencing (`strict_tdd: true`). Write these failing tests before implementation:

1. `copyResultToItems` — valid markdown produces 5 items with `description`, `metaCopy`, `tiktokCopy`, and raw `aiContent`; malformed/empty input returns `[]`.
2. `validateAdCopy` — accepts 5 valid canonical angles; rejects wrong count, unknown angle, duplicates, and empty strings.
3. `migrateLaunchStages` — inserts `copy` at order 3, renumbers `covers` to 4, preserves ids, and is idempotent.
4. `ProductLaunch` copy rendering — stage appears between assets and covers; rows expand/collapse; editing Meta/TikTok persists; per-angle and stage-level generation are wired; "Ver resultado" opens the modal.

| Layer | What to test | Approach |
|-------|-------------|----------|
| Unit | `copyResultToItems` | Parser cases and malformed input. |
| Unit | `studioAdCopyToItems` / `fillStageFromStudio('copy')` | JSON studio maps to 5 items. |
| Unit | `validateAdCopy` | Valid/invalid angle, count, duplicates, empty strings. |
| Unit | `LaunchAiService.generateCopy` | Mock provider and placeholder filling. |
| Unit | `migrateLaunchStages` | Insert, preserve ids, renumber, idempotency. |
| Component | `ProductLaunch` copy stage | Order, expand/collapse, editing, generation, modal. |
| Integration | `pnpm test` and `pnpm build` | Full suite and type-check. |

## Migration / Rollout

Create `loadLaunchesWithMigration` in `src/application/ai/studioMigration.ts` (or adjacent helper) that calls `getLaunches()` and then `migrateLaunchStages` on each launch. Both `useLaunches.refreshLaunches` and `ProductLaunch.tsx loadLaunches` will use this helper.

Rationale for a single helper: the migration is idempotent and pure, and uncontrolled `ProductLaunchPanel` bypasses `useLaunches`. A shared helper guarantees every load path produces normalized stages without duplicating logic.

The migration inserts `copy` at order `3`, shifts `covers`/`landing`/`checkout`/`campaign` up by one, preserves ids/completion/costs/notes/AI content, and does not overwrite `aiResults` or `studio`.

Rollback: revert code and run a reverse migration that removes `copy` and renormalizes orders.

## Open Questions

None.
