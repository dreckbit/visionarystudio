# Proposal: Fix AI Item Mapping in Launch Stages

## Intent

AI-generated stage results currently overwrite user-editable item titles (`description`) with the first line of the markdown response, and the per-item "Generar" button regenerates the entire stage. This change separates the editable item title from the AI body and makes per-item generation generate only that item.

## Scope

### In Scope
- Separate `description` (editable title) from `aiContent` (AI body) in mapping logic.
- Merge AI-generated sections into existing items by normalized title or stable order instead of replacing/appending blindly.
- Add per-item generation in `LaunchAiService`, `ProductLaunch`, and `StageItemRow`.
- Adjust prompts or instructions so single-item generation produces the same structured output as stage generation.

### Out of Scope
- Full data-model migration for launches already corrupted by overwritten descriptions.
- New AI stages or changes to image generation.
- UI redesign beyond the per-item button behavior.

## Capabilities

### New Capabilities
- `ai-item-generation`: Generate AI content for a single launch substage item without regenerating the whole stage.
- `launch-ai-result-mapping`: Map AI stage output into existing `LaunchStageItem`s while preserving `description` as the editable title.

### Modified Capabilities
- None.

## Approach

1. In `resultConverters.ts`, stop deriving `description` from AI content; keep it as the user-editable title and store the full AI response in `aiContent`.
2. Update `upsertAiItems` in `ProductLaunch.tsx` to match generated sections to existing items by normalized title or by stable order, updating `aiContent` and stage-specific fields (`scene`, `sampleContext`, `script`, `music`) without touching `description`. Unmatched sections append as new AI items.
3. Add `generateStageItem(stage, item, launch, analysis)` to `LaunchAiService.ts`, using the existing stage prompt with an appended instruction that scopes output to the requested item/title. Reuse parsing logic.
4. Wire `StageItemRow`'s "Generar" button to `handleGenerateStageItem`, while keeping the stage header button on full-stage generation.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/application/ai/resultConverters.ts` | Modified | Stop overwriting `description`; preserve full content in `aiContent`. |
| `src/components/ProductLaunch.tsx` | Modified | Merge AI items by title/order; add per-item handler; update `StageItemRow` wiring. |
| `src/application/ai/LaunchAiService.ts` | Modified | Add `generateStageItem` method. |
| `public/ai-prompts/*.md` | Modified | Add per-item scoping instructions where needed. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Title normalization fails for heavily renamed items | Med | Fallback to positional matching; unmatched sections append as new items. |
| Per-item prompt produces different structure than stage prompt | Med | Reuse same base prompt with appended scoping instruction and validate parser output. |
| Existing corrupted descriptions remain confusing | Med | Document workaround: regenerate per item once after deploy. |

## Rollback Plan

Revert the PR/commit. The code changes are localized and stateless; persisted launches keep their current data shape (`description` + `aiContent`). No migration needed.

## Dependencies

- None.

## Success Criteria

- [ ] Clicking "Generar" on a substage item generates only that item's AI content.
- [ ] Item titles are never overwritten by AI markdown headers.
- [ ] Repeated per-item generation updates the same item instead of duplicating it.
- [ ] Stage-level "Generar" still regenerates all AI items in that stage.
- [ ] `pnpm test` and `pnpm build` pass.
