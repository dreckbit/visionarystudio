## Exploration: Fix AI item mapping / description overwrite

### Current State

- `LaunchStageItem` currently mixes two concerns in `description`: it is both the editable item name shown in the UI and, after AI generation, the first line of the generated markdown.
- `createAiItem` (`src/application/ai/resultConverters.ts:7-17`) trims content and sets `description` to `trimmed.split('\n')[0].slice(0, 80)`. `aiContent` receives the full content.
- For `mercado`, `marketResultToItems` returns a single item, and `upsertAiItems` (`src/components/ProductLaunch.tsx:142-159`) replaces the whole stage with that item. Because `market-study.md` starts with `### 🕵️‍♂️ REPORTE DE INTELIGENCIA DE MERCADO`, the editable name becomes that header.
- For `assets`, `assetsResultToItems` splits by `### 🎬 ...` and returns multiple items. `upsertAiItems` keeps non-AI items and appends the new AI items, so every click on any item's "Generar" duplicates the set of angles below the defaults.
- The per-item "Generar" button in `StageItemRow` (`src/components/ProductLaunch.tsx:395-404`) calls `onGenerateAi(launch, stageType)`, which is `handleGenerateStageAi`. That function generates the full stage and then applies all parsed items.

### Affected Areas

- `src/application/ai/resultConverters.ts` — `createAiItem` derives `description` from content; `assetsResultToItems` splits all angles.
- `src/components/ProductLaunch.tsx` — `upsertAiItems` replaces/appendes instead of merging by item; `StageItemRow` calls stage-level generation; `handleGenerateStageAi` has no per-item path.
- `src/application/ai/LaunchAiService.ts` — only stage-level `generateStage` exists; no item-level generation.
- `src/types.ts` — `LaunchStageItem` has `description` and `aiContent` but no invariant separating title from AI body.
- `public/ai-prompts/market-study.md` and `public/ai-prompts/assets-creativos.md` — stage-level prompts; per-item generation may need narrower prompts.

### Approaches

1. **Merge AI content into existing items by title**
   - Keep `description` as the user-editable title. When AI content arrives, match each generated section to an existing item by normalized title (remove emojis, case, accents) or by order.
   - Update only `aiContent`, `scene`, `sampleContext`, `script`, etc., leaving `description` untouched.
   - For market study, update the single existing item's `aiContent` without changing its description.
   - Pros: minimal data-model change; preserves user's edits.
   - Cons: matching by title is heuristic; renamed items may fail to match.
   - Effort: Medium.

2. **Introduce explicit `aiContent` ownership and per-item generation**
   - Add `generateStageItem(stage, item, launch, analysis)` to `LaunchAiService`. For assets it uses a narrowed prompt that asks for one angle only; for mercado it delegates to the stage prompt.
   - Change `StageItemRow` to call `onGenerateAiItem(launch, stage, item)` instead of `onGenerateAi(launch, stage)`.
   - Stage-header "Generar" keeps calling stage-level generation for all items.
   - Keep `description` as the editable title and never overwrite it from AI content.
   - Pros: fixes both root causes (description overwrite and whole-stage generation from substage); aligns UI intent with behavior.
   - Cons: needs new prompt(s) or prompt concatenation for single-angle generation; more code paths.
   - Effort: Medium-High.

3. **Generate full stage but extract only the requested section**
   - Reuse existing prompts and `generateStage`; after receiving the response, parse and apply only the section whose title matches the clicked item.
   - Pros: no new prompts; quick to implement.
   - Cons: wastes tokens/time on every per-item click; still generates unused angles; UX may feel slow.
   - Effort: Low-Medium.

### Recommendation

Adopt **Approach 2 with a fallback to Approach 1 for the merge logic**:
- Change the model so `description` is always the editable item title and `aiContent` is always the AI-produced body.
- Implement per-item generation via a new `LaunchAiService.generateStageItem` method (or an optional `itemDescription` parameter) so the substage "Generar" button only generates that substage.
- For the merge, match generated sections to existing items by normalized description. If no match exists, append as a new AI item with `description` set to the generated header (current behavior) to remain robust.

### Risks

- Matching generated headers to user-editable titles is fragile if users rename items heavily. Consider storing an `aiKey` or `templateKey` (e.g. `beneficio-especifico`) on default items to match deterministically.
- Per-item prompts for assets need to produce the same `Scene/Sample Context/Guión` structure as the full prompt; otherwise the production-sheet fields won't populate.
- Existing launches already have `description` overwritten with AI headers. A migration or graceful fallback is needed: on first load after the fix, treat the current `description` as `aiContent` header if it looks like a markdown header, or keep it as description and regenerate content.
- Tests should cover both single-item (`mercado`) and multi-item (`assets`) merges, including repeated generation to assert no duplicates.

### Ready for Proposal

Yes. The next recommended SDD phase is `sdd-propose` to decide the exact prompt strategy (new per-item prompt vs. appended instruction), the matching algorithm, and the migration/rollback plan.
