# Spec: Fix AI Item Mapping

## 1. Functional Requirements

### 1.1 Launch AI Result Mapping

| ID | Requirement |
|---|---|
| LM-1 | `description` MUST stay editable; AI output MUST NOT overwrite it. |
| LM-2 | The full AI output MUST be stored in `aiContent`. |
| LM-3 | Sections MUST map to existing items by normalized title, then stable order. |
| LM-4 | `scene`, `sampleContext`, `script`, and `music` MUST update on matched items. |
| LM-5 | Repeated generation MUST update matched items, not duplicate them. |
| LM-6 | `mercado` MUST update its single item without adding/removing items. |
| LM-7 | Unmatched sections MAY append as `source: 'ai'` items. |

### 1.2 AI Item Generation

| ID | Requirement |
|---|---|
| IG-1 | Per-item generation MUST target one substage item. |
| IG-2 | The stage prompt MUST be reused with an appended item-scoping instruction. |
| IG-3 | The substage row "Generar" button MUST trigger per-item generation. |
| IG-4 | Per-item generation MUST leave other stage items unchanged. |
| IG-5 | The single-item result MUST map using stage-level rules. |
| IG-6 | The stage header "Generar" button MUST keep generating the whole stage. |

## 2. Acceptance Scenarios

### Market Study

#### Scenario: Market study keeps the original title

- GIVEN a `mercado` item named "Estudio de Mercado"
- WHEN the user clicks the stage "Generar" button
- THEN the title stays unchanged, `aiContent` stores the AI response, and "Ver resultado" displays it

### Assets Stage

#### Scenario: Assets stage fills existing items without duplication

- GIVEN an `assets` stage whose items match the generated angle headers
- WHEN the user clicks the stage "Generar" button
- THEN each item receives `aiContent`/scene/sampleContext/script, music goes to the first item, and no duplicates append

#### Scenario: Repeated assets generation replaces content

- GIVEN an `assets` stage with AI items
- WHEN the user clicks the stage "Generar" button again
- THEN the item count stays the same and matched items' `aiContent` updates

### Single Assets Item

#### Scenario: Single substage generation updates only that item

- GIVEN an `assets` stage with items A, B, and C
- WHEN the user clicks "Generar" on item B
- THEN only B receives `aiContent`/scene/sampleContext/script; A and C stay unchanged

### Manual Rename

#### Scenario: Manual rename survives AI generation

- GIVEN an item renamed to "Promesa premium"
- WHEN the stage is regenerated
- THEN the title stays "Promesa premium" and `aiContent` updates on match

### Edge Cases

#### Scenario: Repeated per-item generation does not duplicate

- GIVEN item B already has `aiContent`
- WHEN the user clicks "Generar" on item B again
- THEN the existing item updates and no duplicate is created

#### Scenario: Per-item generation with missing analysis

- GIVEN the launch has no linked analysis
- WHEN the user clicks "Generar" on a substage row
- THEN the system shows an error toast and leaves the item unchanged

## 3. Verification Criteria

- `pnpm test` and `pnpm build` pass.
- Unit tests cover mapping, repeated generation, and rename survival.
- Manual check confirms per-item "Generar" updates only the selected item.
- No new console warnings or errors.

## 4. Out of Scope / Non-Goals

- Migrating previously corrupted descriptions.
- New AI stages or image generation changes.
- UI redesign beyond per-item button behavior.
- Deterministic `templateKey` matching for default items.
- Backend AI provider changes unrelated to scoping.

## 5. Technical Notes

- `description` = editable title; `aiContent` = AI body.
- Title normalization strips case, accents, and non-alphanumeric noise.
- Per-item generation reuses the stage prompt plus an item-scoping instruction.
- Mapping merges by title, then position; unmatched sections append as `source: 'ai'` items.
- `LaunchAiService` adds `generateStageItem(stage, item, launch, analysis)`.
- `StageItemRow` wires its "Generar" button to `onGenerateAiItem`.
