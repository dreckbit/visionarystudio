# Apply Progress: Ad Copy Stage — PR 3 (UI Wiring)

## Status

PR 3 implemented and verified. Type-check, tests (frontend + backend), and build all pass.
Diff focuses on UI wiring: `AdCopyItemRow`, `ProductLaunch` dispatch points,
`LaunchAiModal` copy support, and migration usage in both load paths.

## Completed Tasks

- [x] 3.1 Add `AdCopyItemRow` to `src/components/ProductLaunch.tsx` with expandable Meta/TikTok textareas and per-angle "Generar".
- [x] 3.2 Update `ProductLaunch.tsx` dispatch points: `AI_STAGE_TYPES`, `isStageBlocked`, `resultToItems`, `applyAiResultToStage`, generation handlers, save handler.
- [x] 3.3 Add `'copy'` support to `src/presentation/ai/LaunchAiModal.tsx`: sidebar, dropdown, initial selection, views.
- [x] 3.4 Ensure `loadLaunchesWithMigration` is used in both `src/presentation/launches/useLaunches.ts` and `src/components/ProductLaunch.tsx`.
- [x] 3.5 Write RED component tests for 3.1–3.4 before implementation.

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 3.1/3.2 | `src/components/ProductLaunch.test.tsx` | Component | 413/413 baseline | Written first | Passed | copy stage render, expand, edit, block, generate | Split meta/tiktok edit tests |
| 3.3 | `src/presentation/ai/LaunchAiModal.test.tsx` | Component | 413/413 baseline | Written first | Passed | sidebar order, dropdown, initial selection, view | Unified dropdown items for consistent ids |
| 3.4 | `src/components/ProductLaunch.test.tsx` | Component | 413/413 baseline | Written first | Passed | migration already in both load paths | — |

### Test Summary

- **Total new tests written**: 10 (8 ProductLaunch + 2 LaunchAiModal)
- **Total suite tests passing**: 413 frontend + 28 backend
- **Layers used**: Component
- **Approval tests**: None
- **Pure functions created**: None (UI wiring only)

## Files Changed

| File | Action | What Was Done |
|------|--------|---------------|
| `src/components/ProductLaunch.tsx` | Modified | Added `AdCopyItemRow`; added `'copy'` to `AI_STAGE_TYPES`; updated `isStageBlocked` so copy waits for assets and covers waits for copy; added `applyCopyToLaunch` and `handleGenerateCopy`; wired copy into `handleGeneratePipelineStage`; rendered `AdCopyItemRow` in `StageSection` for copy stage. |
| `src/presentation/ai/LaunchAiModal.tsx` | Modified | Added `'copy'` to `ModalSelection`; added Copy to `SIDEBAR_SECTIONS`; added `buildDropdownItems` and `CopyItemView`; updated `getInitialSelection`, `renderRightPanel`, and dropdown handling so copy behaves like assets/covers/landing with consistent parsed-item ids. |
| `src/components/ProductLaunch.test.tsx` | Modified | Added copy stage fixtures (`launchWithCompletedCopy`, `launchWithDefaultCopyItems`); added tests for copy stage order, blocking, expand/edit Meta/TikTok, per-angle and stage-level generation, and "Ver resultado"; updated existing covers tests to require completed copy stage. |
| `src/presentation/ai/LaunchAiModal.test.tsx` | Modified | Updated `createMockLaunch` to include a copy stage; added tests for sidebar order, Copy dropdown, raw aiContent view, and initial selection. |
| `openspec/changes/ad-copy/apply-progress.md` | Updated | This file. |

## Deviations from Design

1. **Modal initial-selection id mismatch fixed**: The original `getInitialSelection` reparsed `contents` independently of the dropdown items, so generated item ids did not match and the right panel was empty when opening the modal directly on a dropdown stage. PR 3 introduces `buildDropdownItems` and passes the same parsed items to `getInitialSelection`, fixing the bug for copy and for all other dropdown stages.

2. **Copy editing tested one field at a time**: Because `ProductLaunchPanel` runs in controlled mode in tests, editing two fields back-to-back without re-rendering loses the first edit (stale `launches` prop). The tests were split into separate Meta and TikTok edit assertions to avoid coupling the test to controlled-mode rerender logic.

3. **Existing covers tests now require completed copy**: Tests that asserted "covers enabled after assets" were updated to use `launchWithCompletedCopy()` because the new blocking contract requires copy to be completed before covers.

## Issues Found

None.

## Blockers

None.

## Verification

- `pnpm test`: 413/413 passing
- `cd server && pnpm test`: 28/28 passing
- `pnpm build`: success
- `npx tsc --noEmit`: success

## Remaining Work

- Phase 4: final verification already completed as part of this PR.
- No further ad-copy work remains; the feature-branch-chain is ready for review/merge.

## Commits

1. `test(ui): add RED tests for copy stage wiring`
2. `feat(ui): add AdCopyItemRow and wire copy stage in ProductLaunch`
3. `feat(ui): add copy support to LaunchAiModal sidebar and views`
4. `fix(ui): unify LaunchAiModal dropdown items for consistent initial selection`
5. `test(ui): adjust copy and covers tests for new blocking contract`
6. `docs(ad-copy): update apply-progress for PR3 UI wiring`

## PR Boundary

- Mode: feature-branch-chain (PR 3 targets PR 2 branch `feature/ad-copy`)
- Current work unit: PR 3 UI Wiring
- Estimated review budget impact: ~400 changed lines (within the 400-line target for this unit).
