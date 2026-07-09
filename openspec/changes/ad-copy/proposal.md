# Proposal: Ad Copy Stage for Product Launch

## Intent

Add a dedicated `copy` launch stage between `assets` and `covers` so the team can generate, review, and edit Meta and TikTok ad copy before cover and landing work. The stage mirrors the existing `assets` card pattern but is text-only and focused on platform-specific copy.

## Scope

### In Scope
- Insert `copy` stage at order 3, after `assets` (order 2) and before `covers` (now order 4).
- Canonical 5 angles: Beneficio Específico, Emocional, Comparación, Validación, Testimonio.
- Each angle row is clickable and expands to show two editable textareas: Meta copy and TikTok copy.
- Stage-level "Generar" regenerates all 5 angles; per-angle "Generar" regenerates one angle.
- "Ver resultado" opens the existing generic markdown modal.
- Extend `public/ai-prompts/studio-completo.md` with an `adCopy` section; add fallback `public/ai-prompts/ad-copy.md`.
- Update types, schema, AI service, result converter, and UI.
- Migrate persisted launches to insert the new stage while preserving existing data.

### Out of Scope
- Hook/headline separation, secondary description, cost chips, checklist, voice-over, or music.
- Custom modal, image generation, or AI provider changes.
- Checkout, campaign, or redesign of unrelated launch UI.

## Capabilities

### New
- `launch-copy-stage`: generate, display, and edit 5 Meta/TikTok ad copy angles.

### Modified
- `launches`: insert `copy` in stage ordering and AI result mapping; migrate existing launches.

## Approach

1. Extend `src/types.ts` and `src/application/ai/studioSchema.ts` with `copy` stage and `adCopy` shape.
2. Add `public/ai-prompts/ad-copy.md` and wire it through prompt loading, generation, and result conversion.
3. Extend `public/ai-prompts/studio-completo.md` to include the `adCopy` JSON section.
4. Reuse the existing `assets` card rendering pattern in `src/components/ProductLaunch.tsx`: clickable angle rows that expand into the two copy fields.
5. Migrate persisted launches on load to insert `copy` between `assets` and `covers`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/types.ts` | Modified | Add `copy` to `LaunchStageType`, `LaunchAiStage`, `LAUNCH_STAGES`, and `AiGeneratedContent`. |
| `public/ai-prompts/ad-copy.md` | New | Fallback prompt for copy-stage regeneration. |
| `public/ai-prompts/studio-completo.md` | Modified | Add `adCopy` section with 5 angles and Meta/TikTok fields. |
| `src/application/ai/*` | Modified | Load prompt, generate, validate, and parse `copy` results. |
| `src/components/ProductLaunch.tsx` | Modified | Render `copy` stage rows, textareas, and generation actions. |
| `src/presentation/launches/useLaunches.ts` | Modified | Migration helper inserts `copy` and renumbers downstream stages. |
| `src/components/ProductLaunch.test.tsx` | Modified | Tests for stage ordering, generation, and editing. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Existing launch order/IDs become inconsistent. | Med | Load migration normalizes order and preserves IDs. |
| AI returns malformed or mixed-platform copy. | Med | Defensive parser + editable raw `aiContent`. |
| Extending `studio-completo.md` affects other stages. | Low | Validate full JSON schema and run existing tests. |
| Per-angle regeneration duplicates or overwrites wrong item. | Med | Reuse established item-mapping by canonical angle title. |

## Rollback Plan

Revert the code changes and run a reverse migration that removes the `copy` stage and renormalizes the orders of `covers` and `landing`. If persisted launch data is corrupted, restore from an IndexedDB export.

## Dependencies

- Naming stage output (`chosenName`, `chosenPromise`) feeds the copy prompt placeholders.
- Existing assets-stage card UI and generation patterns.
- Unified `studio-completo.md` prompt structure.

## Success Criteria

- [ ] `copy` stage appears between `assets` and `covers` for new and migrated launches.
- [ ] The stage shows 5 canonical angles, each with Meta and TikTok copy textareas.
- [ ] Clicking an angle row expands/collapses the copy fields.
- [ ] Stage-level "Generar" populates all 5 angles; per-angle "Generar" updates only that angle.
- [ ] "Ver resultado" opens the existing generic markdown modal with the AI output.
- [ ] Existing launches retain data and progress after migration.
- [ ] `covers` and `landing` stages remain unaffected except for renumbered orders.
- [ ] `pnpm test` and `pnpm build` pass.
