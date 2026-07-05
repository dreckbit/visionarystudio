# Delta Spec: Ad Copy Stage

## ADDED Requirements

### Requirement: Ad Copy stage exists in launch pipeline

The system MUST include a `copy` `LaunchStageType` at order 3, after `assets` and before `covers`. The stage MUST contain five default items with canonical names: "Beneficio Específico", "Emocional", "Comparación", "Validación", "Testimonio".

#### Scenario: New launch creates copy stage

- GIVEN a launch from an analysis
- WHEN stages initialize and `copy` expands
- THEN `copy` order 3 with five canonical items
- AND `covers` order 4

### Requirement: Editable platform copy fields

Each angle row MUST expand to show "Meta copy" and "TikTok copy" textareas. Edits MUST persist to `metaCopy` and `tiktokCopy`; `aiContent` MUST stay the raw AI output.

#### Scenario: Editing copy fields

- GIVEN a `copy` angle row
- WHEN the user edits Meta or TikTok
- THEN `metaCopy`/`tiktokCopy` updates and `aiContent` is unchanged

### Requirement: AI generation and prompt contract

The system MUST generate ad copy via the unified studio prompt, returning `adCopy` JSON, or via `loadPrompt('copy')`. Stage-level "Generar" regenerates all five angles; per-angle "Generar" regenerates one angle; both overwrite `metaCopy` and `tiktokCopy` for affected angles.

#### Scenario: Regeneration overwrites edits

- GIVEN edits on the "Emocional" angle
- WHEN per-angle "Generar" runs
- THEN the angle receives new `metaCopy`, `tiktokCopy`, and `aiContent`
- AND the other four angles remain unchanged

### Requirement: View AI result

The stage-level "Ver resultado" on the `copy` card MUST open the existing generic markdown modal with the raw `aiContent` for the copy stage.

#### Scenario: Open copy stage result modal

- GIVEN a copy stage with AI content
- WHEN the user clicks stage-level "Ver resultado"
- THEN the generic markdown modal opens with the raw `aiContent`

## MODIFIED Requirements

### Requirement: Launch AI result mapping

AI result mapping MUST support `copy`, matching by canonical angle title and updating in place.

(Previously: mapping supported `assets`, `covers`, `landing`, and `mercado` only.)

#### Scenario: Copy generation maps by angle

- GIVEN a `copy` stage with canonical items
- WHEN stage-level "Generar" runs
- THEN each matched item receives `metaCopy` and `tiktokCopy`
- AND no duplicate items are appended

### Requirement: Launch stage ordering

The pipeline MUST insert `copy` between `assets` and `covers`; stages are blocked until prior AI stages complete.

(Previously: pipeline order was mercado → naming → assets → covers → landing.)

#### Scenario: Copy and covers blocking

- GIVEN `assets` is not completed
- WHEN `copy` and `covers` render
- THEN generation actions on both are disabled

### Requirement: AI service and modal stage support

`LaunchAiStage`, `STAGE_TO_FILE`, `LaunchAiService`, and `LaunchAiModal` MUST support `copy`.

(Previously: `LaunchAiStage` supported naming, mercado, assets, covers, and landing only.)

#### Scenario: Modal lists copy stage

- GIVEN a launch with a copy stage
- WHEN `LaunchAiModal` opens
- THEN `copy` appears in the stage list with the raw `aiContent`

## Data Model Changes

| Type/Schema | Change |
|---|---|
| `LaunchStageType` / `LaunchAiStage` | Add `'copy'` |
| `LAUNCH_STAGES` | Insert `copy` at order 3 with five canonical items; renumber downstream |
| `AiGeneratedContent` | Add `copy: string` |
| `UnifiedStudio` | Add `adCopy: { angle: CoverAngle, metaCopy: string, tiktokCopy: string }[]` |
| `LaunchStageItem` | Add `metaCopy?: string`, `tiktokCopy?: string`; keep raw result in `aiContent` |

## API/Prompt Contract

### Unified Studio Output

`studio-completo.md` MUST return `adCopy` as five `{ angle, metaCopy, tiktokCopy }` objects: `"adCopy": [ { "angle": "Beneficio Específico", "metaCopy": "...", "tiktokCopy": "..." }, ... ]`.

### Per-Stage Markdown Output

`ad-copy.md` MUST produce one `### 📝 Copy - {Angle}` section per angle with `**Meta:**` and `**TikTok:**` blocks. `copyResultToItems` extracts them into `LaunchStageItem`s with `description`, `metaCopy`, `tiktokCopy`, and `aiContent` = raw section. Malformed input returns `[]`.

## Migration Rules

Insert `copy` between `assets` and `covers` if missing; preserve IDs; renumber; default to five canonical items; do not overwrite `aiResults` or `studio`; be idempotent.

## TDD Sequencing

Write failing converter, schema, migration, and component tests before implementation.
