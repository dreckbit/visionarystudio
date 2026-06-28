# Design: Fix AI Item Mapping in Launch Stages

## Technical Approach

Separate the editable item title (`description`) from the AI body (`aiContent`). Stage-level generation will merge AI sections into existing items by normalized title, updating only AI fields. Per-item generation will reuse the same stage prompt with an appended scoping instruction and apply the result to the selected item only. No data migration is implemented; existing corrupted titles are left untouched and will stabilize after the next per-item/stage regeneration.

## Architecture Decisions

### Decision: Merge AI sections by normalized title, with position fallback for single-item generation

**Choice**: Match generated items to existing items by normalized title. For single-item generation, if the title does not match, apply the generated content to the originally selected item by id. Unmatched sections from stage-level generation append as `source: 'ai'` items.

**Alternatives considered**:
- Replace the entire stage on every generation (current behavior, causes duplication and title loss).
- Match by a new `templateKey` field (deterministic, but requires data-model changes and migration).
- Generate the full stage for every per-item click and discard unselected sections (wasteful, slow).

**Rationale**: Title normalization is enough for default items whose names map directly to AI headers. The position/id fallback keeps renamed per-item generation safe. It requires no schema migration and preserves user edits.

### Decision: Keep `description` as the editable title

**Choice**: Never overwrite `description` from AI output. `aiContent` always holds the full AI body. For newly appended AI items, `description` is initialized from the generated header.

**Alternatives considered**:
- Introduce a separate `aiTitle` field and migrate old data.
- Use `description` for AI headers and add an `editableTitle` field.

**Rationale**: The existing type already has both fields. This satisfies LM-1/LM-2 with the smallest change and keeps component bindings unchanged.

### Decision: Reuse stage prompts with an appended instruction for per-item generation

**Choice**: `LaunchAiService.generateStageItem` loads the same `.md` prompt, fills it, and appends a runtime instruction scoped to the requested item. No new prompt files are added.

**Alternatives considered**:
- New `public/ai-prompts/*-single.md` files per stage.
- Generate the whole stage and extract the matching section.

**Rationale**: One prompt source of truth avoids drift between stage and per-item output structures. Appending an instruction is cheaper than generating unused angles.

## Data Flow

```
Stage header "Generar"
  → handleGenerateStageAi
  → LaunchAiService.generateStage
  → provider.generate
  → resultToItems(stage, content)
  → applyAiResultToStage
  → mergeAiItems(existing, generated)
  → saveLaunch

Substage row "Generar"
  → StageItemRow.onGenerateAiItem
  → handleGenerateStageItem
  → LaunchAiService.generateStageItem
  → provider.generate
  → resultToItems(stage, content)
  → applySingleAiResultToStage(launch, stage, content, item.id)
  → mergeAiItems(existing, generated, { targetItemId })
  → saveLaunch
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/application/ai/resultConverters.ts` | Modify | Add `normalizeTitle`; add `mergeAiItems`; stop deriving `description` for matched items; allow `assetsResultToItems` to parse a single angle. |
| `src/application/ai/LaunchAiService.ts` | Modify | Add `generateStageItem(stage, item, launch, analysis, onProgress?)` that reuses `generateStage` logic with an appended item-scoping instruction. |
| `src/components/ProductLaunch.tsx` | Modify | Replace `upsertAiItems` with `mergeAiItems`; add `handleGenerateStageItem`; add `onGenerateAiItem` prop to `StageItemRow` and `StageSection`; wire substage button to per-item generation. |
| `src/application/ai/resultConverters.test.ts` | Modify | Add tests for `mergeAiItems` covering title matching, repeated generation, manual rename survival, mercado single item, and unmatched append. |
| `src/application/ai/LaunchAiService.test.ts` | Modify | Add tests for `generateStageItem` asserting prompt includes the item-scoping instruction and provider is called. |

## Interfaces / Contracts

```ts
// src/application/ai/resultConverters.ts
export function normalizeTitle(title: string): string;

export function mergeAiItems(
  existing: LaunchStageItem[],
  generated: LaunchStageItem[],
  options?: { targetItemId?: string }
): LaunchStageItem[];

// src/application/ai/LaunchAiService.ts
async generateStageItem(
  stage: LaunchAiStage,
  item: LaunchStageItem,
  launch: ProductLaunch,
  analysis: Partial<Analysis>,
  onProgress?: (subProgress: number, message: string) => void
): Promise<string>;

// src/components/ProductLaunch.tsx
StageItemRow: {
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
}

StageSection: {
  onGenerateAiItem?: (launch: ProductLaunch, stage: LaunchAiStage, item: LaunchStageItem) => void;
}
```

### Merge rules

1. `mercado`: update the single existing item by position; never add/remove items.
2. Other stages: for each generated item, find an unmatched existing item whose normalized `description` equals the generated title; update it. If no title match and `targetItemId` is provided, apply to that item. Otherwise append as `source: 'ai'`.
3. Preserve every field not produced by the converter (`description`, `completed`, `cost`, `notes`, `imageUrl`).

### Per-item instruction template (appended in code)

- `mercado`: `Generá el reporte para el item: "${item.description}".`
- `assets`: `Generá ÚNICAMENTE el ángulo "${item.description}". Incluí Scene, Sample Context y Guión. No generes otros ángulos ni la sección de música.`

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | `mergeAiItems` | Vitest: market study single-item update, assets title matching, repeated generation without duplication, renamed item survival, unmatched append, single-item target fallback. |
| Unit | `assetsResultToItems` single angle | Vitest: one-angle response returns one item with parsed `scene`/`sampleContext`/`script`. |
| Unit | `LaunchAiService.generateStageItem` | Vitest with mocked provider: prompt contains the item description and scoping instruction. |
| Integration | Component-level handler | Manual check: per-item "Generar" updates only the clicked item and leaves the stage header flow intact. |
| Build | Type check and tests | `pnpm test` and `pnpm build` must pass. |

## Migration / Rollout

No automatic migration is implemented (out of scope). Launches with `description` already overwritten by AI headers will keep those strings as user-editable titles. After deploy, users can regenerate the stage or each item; the new merge logic will keep the current title and populate `aiContent` instead of overwriting again.

## Open Questions

- None.
