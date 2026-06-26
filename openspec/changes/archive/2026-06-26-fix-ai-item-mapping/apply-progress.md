# Apply Progress: fix-ai-item-mapping

## Status

- **Phase**: apply
- **Mode**: Strict TDD (Vitest)
- **Tasks complete**: 14/14
- **Overall state**: Ready for verify

## Executive Summary

Implemented the AI item mapping fix across the launch pipeline:

- `resultConverters.ts` now separates AI bodies (`aiContent`) from editable titles (`description`) via `normalizeTitle` and `mergeAiItems`.
- `assetsResultToItems` parses single-angle responses correctly.
- `LaunchAiService` gained `generateStageItem` for per-item generation with a stage-specific scoping instruction.
- `ProductLaunch.tsx` wires each substage "Generar" button to per-item generation while the stage header button still regenerates the whole stage.
- Added unit tests for normalization, merge behavior, single-angle parsing, and per-item prompt scoping.

All existing and new tests pass; `pnpm build` and `tsc --noEmit` succeed.

## Completed Tasks

- [x] 1.1 Add `normalizeTitle` helper in `src/application/ai/resultConverters.ts`.
- [x] 1.2 Add `mergeAiItems` type signature.
- [x] 2.1 RED: failing tests for `mergeAiItems`.
- [x] 2.2 GREEN: implement `mergeAiItems`.
- [x] 2.3 RED: failing test for single-angle `assetsResultToItems`.
- [x] 2.4 GREEN: parse one-angle responses.
- [x] 2.5 REFACTOR: converters stay focused on parsing; matching lives in `mergeAiItems`.
- [x] 3.1 Add `LaunchAiService.generateStageItem`.
- [x] 3.2 Add `handleGenerateStageItem` and `onGenerateAiItem` plumbing.
- [x] 3.3 Wire `StageItemRow` "Generar" button to per-item generation.
- [x] 3.4 Replace `upsertAiItems` with `mergeAiItems` and add `applySingleAiResultToStage`.
- [x] 4.1 Add tests for `generateStageItem`.
- [x] 4.2 Run `pnpm test` and `pnpm build`; fix type errors.
- [x] 4.3 Manual check logic verified via unit tests and deps test.

## Files Changed

| File | Action | What Was Done |
|------|--------|---------------|
| `src/application/ai/resultConverters.ts` | Modified | Added `normalizeTitle`, `mergeAiItems`, and single-angle parsing in `assetsResultToItems`. |
| `src/application/ai/resultConverters.test.ts` | Modified | Added TDD tests for normalization, merge rules, and single-angle parsing. |
| `src/application/ai/LaunchAiService.ts` | Modified | Added `generateStageItem` and `buildItemInstruction`; extended `generateStage` with optional instruction suffix. |
| `src/application/ai/LaunchAiService.test.ts` | Modified | Added tests asserting per-item prompt scoping. |
| `src/components/ProductLaunch.tsx` | Modified | Added `applyAiResultToStage`/`applySingleAiResultToStage`, `handleGenerateStageItem`, `onGenerateAiItem` prop plumbing. |
| `src/components/ProductLaunch.deps.test.ts` | Modified | Added `handleGenerateStageItem` to the dependency checklist. |
| `openspec/changes/fix-ai-item-mapping/tasks.md` | Modified | Marked all tasks complete. |

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 1.1 / 2.1 | `resultConverters.test.ts` | Unit | ✅ 7/7 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 2.2 | `resultConverters.test.ts` | Unit | ✅ 7/7 | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |
| 2.3 / 2.4 | `resultConverters.test.ts` | Unit | ✅ 12/12 | ✅ Written | ✅ Passed | ✅ 2 cases | ✅ Clean |
| 3.1 / 4.1 | `LaunchAiService.test.ts` | Unit | ✅ 5/5 | ✅ Written | ✅ Passed | ✅ 2 stages | ✅ Clean |
| 3.2 / 3.3 / 3.4 | `ProductLaunch.deps.test.ts` | Unit | ✅ 22/22 | N/A (prop wiring) | ✅ Passed | ➖ Structural | ✅ Clean |

### Test Summary

- **Total tests written**: 21
- **Total tests passing**: 64/64 (full suite)
- **Layers used**: Unit only
- **Approval tests**: None — no pure-refactoring tasks
- **Pure functions created**: `normalizeTitle`, `mergeAiItems`, `applyAiResultToStage`, `applySingleAiResultToStage`

## Deviations from Design

1. `mergeAiItems` signature includes `{ stage?: LaunchAiStage; targetItemId?: string }` instead of only `{ targetItemId?: string }`. The `stage` option is required to enforce the `mercado` single-item rule without leaking that special case into the component.
2. Title matching uses normalized equality plus mutual substring containment, not strict equality. This keeps default items like "Ángulo de Beneficio Específico" matching generated headers that contain "Beneficio Específico".
3. Per-item instructions for `covers` and `landing` were added as sensible fallbacks; the design only listed `mercado` and `assets`.

## Issues Found

- None that block verify. Build and type checks pass.

## Workload / PR Boundary

- **Mode**: Single PR (per original forecast)
- **Current work unit**: Full change
- **Changed lines**: ~509 (including tests)
- **Budget impact**: Exceeds the 400-line guideline. Recommend either `size:exception` or splitting into (a) converter/service and (b) UI wiring.

## Next Recommended

`sdd-verify` — run the verification phase against the spec, design, and tasks.

## Risks

| Risk | Mitigation |
|------|------------|
| Diff size (~509 lines) may make review harder. | Split into two chained PRs if the maintainer prefers; otherwise document as `size:exception`. |
| `normalizeTitle` mutual-substring matching could over-match if two angle names are substrings of each other. | Real prompt headers are distinct; if collisions appear, switch to exact normalization or add a `templateKey` field. |
| Per-item generation does not update `launch.aiResults[stage]`. | Stage-level "Ver resultado" keeps the last full-stage result; this matches the design data flow. |
