# Spec: Product Launch AI Behavior

> Promoted from delta specs:
> - `openspec/changes/fix-launch-ai-card-collapse/spec.md` on 2026-06-26.
> - `openspec/changes/fix-ai-item-mapping/spec.md` on 2026-06-26.

## Functional Requirements

### Requirement: Stable launch-state callbacks

The AI generation and launch-mutation callbacks in `ProductLaunchPanel` MUST close over the current `launches` state so that state updates operate on the latest in-memory array.

#### Scenario: Generate AI content inside a substage

- GIVEN a product card is expanded in a substage
- AND the launch list has finished loading from persistent storage
- WHEN the user clicks "Generar con IA"
- THEN the AI request is initiated
- AND the product card remains expanded during and after generation
- AND the generated content appears in the launch without a page reload

#### Scenario: Generate AI content before launches finish loading

- GIVEN the launch list is still initializing (empty array)
- WHEN the user triggers AI generation
- THEN the callback MUST capture the eventual non-empty `launches` array
- AND the post-generation state update MUST preserve all existing launches

#### Scenario: Delete a launch

- GIVEN a launch exists in the list
- WHEN the user deletes the launch
- THEN the launch is removed from the in-memory list
- AND the remaining launches stay visible

#### Scenario: Regenerate AI content for an existing launch

- GIVEN an existing launch already has AI-generated content
- WHEN the user regenerates content for that launch
- THEN the updated content replaces the previous content
- AND other launches in the list remain unchanged

### Requirement: Launch AI result mapping

| ID | Requirement |
|---|---|
| LM-1 | `description` MUST stay editable; AI output MUST NOT overwrite it. |
| LM-2 | The full AI output MUST be stored in `aiContent`. |
| LM-3 | Sections MUST map to existing items by normalized title, then stable order. |
| LM-4 | `scene`, `sampleContext`, `script`, and `music` MUST update on matched items. |
| LM-5 | Repeated generation MUST update matched items, not duplicate them. |
| LM-6 | `mercado` MUST update its single item without adding/removing items. |
| LM-7 | Unmatched sections MAY append as `source: 'ai'` items. |

### Requirement: AI item generation

| ID | Requirement |
|---|---|
| IG-1 | Per-item generation MUST target one substage item. |
| IG-2 | The stage prompt MUST be reused with an appended item-scoping instruction. |
| IG-3 | The substage row "Generar" button MUST trigger per-item generation. |
| IG-4 | Per-item generation MUST leave other stage items unchanged. |
| IG-5 | The single-item result MUST map using stage-level rules. |
| IG-6 | The stage header "Generar" button MUST keep generating the whole stage. |

## Acceptance Scenarios

### Stable launch-state callbacks

- Clicking "Generar con IA" inside a substage keeps the product card expanded.
- The product remains visible in the launch list immediately after generation completes.
- Generated AI content is reflected without requiring a page reload.
- Deleting a launch updates the list correctly and does not collapse other expanded cards.

### Market study

#### Scenario: Market study keeps the original title

- GIVEN a `mercado` item named "Estudio de Mercado"
- WHEN the user clicks the stage "Generar" button
- THEN the title stays unchanged, `aiContent` stores the AI response, and "Ver resultado" displays it

### Assets stage

#### Scenario: Assets stage fills existing items without duplication

- GIVEN an `assets` stage whose items match the generated angle headers
- WHEN the user clicks the stage "Generar" button
- THEN each item receives `aiContent`/scene/sampleContext/script, music goes to the first item, and no duplicates append

#### Scenario: Repeated assets generation replaces content

- GIVEN an `assets` stage with AI items
- WHEN the user clicks the stage "Generar" button again
- THEN the item count stays the same and matched items' `aiContent` updates

### Single assets item

#### Scenario: Single substage generation updates only that item

- GIVEN an `assets` stage with items A, B, and C
- WHEN the user clicks "Generar" on item B
- THEN only B receives `aiContent`/scene/sampleContext/script; A and C stay unchanged

### Manual rename

#### Scenario: Manual rename survives AI generation

- GIVEN an item renamed to "Promesa premium"
- WHEN the stage is regenerated
- THEN the title stays "Promesa premium" and `aiContent` updates on match

### Edge cases

#### Scenario: Repeated per-item generation does not duplicate

- GIVEN item B already has `aiContent`
- WHEN the user clicks "Generar" on item B again
- THEN the existing item updates and no duplicate is created

#### Scenario: Per-item generation with missing analysis

- GIVEN the launch has no linked analysis
- WHEN the user clicks "Generar" on a substage row
- THEN the system shows an error toast and leaves the item unchanged

## Acceptance Criteria

- [ ] Clicking "Generar con IA" inside a substage keeps the product card expanded.
- [ ] The product remains visible in the launch list immediately after generation completes.
- [ ] Generated AI content is reflected without requiring a page reload.
- [ ] Deleting a launch updates the list correctly and does not collapse other expanded cards.
- [ ] Clicking "Generar" on a substage item generates only that item's AI content.
- [ ] Item titles are never overwritten by AI markdown headers.
- [ ] Repeated per-item generation updates the same item instead of duplicating it.
- [ ] Stage-level "Generar" still regenerates all AI items in that stage.
- [ ] `pnpm test` and `pnpm build` pass.

## Verification Criteria

- Automated tests covering the affected callbacks pass.
- Manual workflow check confirms the expanded card persists after AI generation.
- `pnpm test` and `pnpm build` pass.
- Unit tests cover mapping, repeated generation, and rename survival.
- Manual check confirms per-item "Generar" updates only the selected item.
- No new console warnings or errors appear during the affected workflows.
- Existing launch persistence behavior remains unchanged.

## Out of Scope / Non-Goals

- UI redesign or copy changes.
- Backend or AI service changes.
- New features such as optimistic updates, undo, or bulk generation.
- Refactoring the custom `setLaunches` dispatcher into a ref-based or parent-functional-updater pattern.
- Migrating previously corrupted descriptions.
- New AI stages or image generation changes.
- Deterministic `templateKey` matching for default items.
- Backend AI provider changes unrelated to scoping.

## Technical Implementation Notes

- Add `setLaunches` and `launches` to the dependency arrays of the following `useCallback` hooks in `src/components/ProductLaunch.tsx`:
  - `handleGenerateAllAi`
  - `handleGenerateStageAi`
  - `handleSaveAiContent`
  - `handleDeleteLaunch`
- Audit every consumer of the custom `setLaunches` dispatcher in the same file for the same stale-closure pattern and correct any findings in the same pass.
- The fix keeps callback identities consistent with the latest controlled `launches` prop, preventing the updater from running against a stale empty array.
- `description` = editable title; `aiContent` = AI body.
- Title normalization strips case, accents, and non-alphanumeric noise.
- Per-item generation reuses the stage prompt plus an item-scoping instruction.
- Mapping merges by title, then position; unmatched sections append as `source: 'ai'` items.
- `LaunchAiService` adds `generateStageItem(stage, item, launch, analysis)`.
- `StageItemRow` wires its "Generar" button to `onGenerateAiItem`.
