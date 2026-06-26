# Apply Progress: Fix Launch AI Card Collapse

## Status

**partial** — automated fix and verification complete; manual browser scenarios remain pending.

## Executive Summary

Se corrigió el stale-closure en `src/components/ProductLaunch.tsx` agregando `setLaunches` (y `launches` donde faltaba) a los arrays de dependencias de los 11 `useCallback` que consumen el dispatcher. Se agregó una regresión unitaria que valida la presencia de esas dependencias, y `pnpm test`, `pnpm lint` y `pnpm build` pasan sin errores.

## Mode

Strict TDD

## Completed Tasks

- [x] 1.1 Open `src/components/ProductLaunch.tsx` and locate the custom `setLaunches` dispatcher definition.
- [x] 1.2 List every `useCallback` that reads or calls `setLaunches`; confirm the 11 consumers identified in the design.
- [x] 1.3 Record each callback's current dependency array and whether `launches` is already present.
- [x] 2.1 Add `setLaunches` to the dependency array of every `useCallback` that calls the dispatcher.
- [x] 2.2 Add `launches` to the dependency array where it is missing (`handleDeleteLaunch`, `handleGenerateAllAi`, `handleGenerateStageAi`, `handleSaveAiContent`).
- [x] 2.3 Keep callback bodies unchanged; this is a dependency-only fix.
- [x] 3.1 Run `pnpm lint` and confirm no React Hook exhaustive-deps warnings in `src/components/ProductLaunch.tsx`.
- [x] 3.2 Run `pnpm test` and confirm no regressions in `ProductLaunch` related tests.
- [x] 3.3 Run `pnpm build` and confirm the production build succeeds.

## Files Changed

| File | Action | What Was Done |
|------|--------|---------------|
| `src/components/ProductLaunch.tsx` | Modified | Added `setLaunches` (and `launches` where missing) to the dependency arrays of 11 `useCallback` consumers of the custom dispatcher. |
| `src/components/ProductLaunch.deps.test.ts` | Created | Regression test that parses `ProductLaunch.tsx` and asserts every `setLaunches` consumer closes over `setLaunches` and `launches`. |

## Exact Dependency Updates

| Callback | New deps |
|----------|----------|
| `handleToggleItem` | `[launches, expandedId, setLaunches]` |
| `handleUpdateItem` | `[launches, expandedId, setLaunches]` |
| `handleDeleteItem` | `[launches, expandedId, setLaunches]` |
| `handleUpdateStage` | `[launches, expandedId, setLaunches]` |
| `handleChangeStatus` | `[launches, expandedId, setLaunches]` |
| `handleDeleteLaunch` | `[expandedId, launches, setLaunches]` |
| `handleUpdateAdAccount` | `[launches, setLaunches]` |
| `handleGenerateAllAi` | `[aiService, getAnalysisForLaunch, launches, onShowToast, setLaunches]` |
| `handleGenerateStageAi` | `[aiService, getAnalysisForLaunch, launches, onShowToast, setLaunches]` |
| `handleImageConfirm` | `[imageGenModal, launches, onShowToast, setLaunches]` |
| `handleSaveAiContent` | `[launches, onShowToast, setLaunches]` |

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| Unit 1: Fix stale-closure deps | `src/components/ProductLaunch.deps.test.ts` | Unit | N/A (no existing tests for this file) | ✅ Written | ✅ Passed | ✅ 22 cases (11 callbacks × 2 deps) | ➖ None needed |

### Test Summary
- **Total tests written**: 22
- **Total tests passing**: 22
- **Layers used**: Unit (22)
- **Approval tests**: None — no refactoring tasks
- **Pure functions created**: 0

## Verification Results

- `pnpm test`: ✅ 52 passed (8 test files)
- `pnpm lint` (`tsc --noEmit`): ✅ no errors
- `pnpm build`: ✅ production build succeeded

## Deviations from Design

None — implementation matches design.

## Issues Found

None in the affected code. The working tree has unrelated pre-existing modifications in `.atl/skill-registry.md` and `.npmrc` that should not be included in this change's commit/PR.

## Remaining Tasks

- [ ] 4.1 Expand a product card in a substage, click "Generar con IA", and verify the card stays expanded after generation completes.
- [ ] 4.2 Delete a launch and verify the remaining launches stay visible and expanded cards do not collapse.
- [ ] 4.3 Regenerate AI content for an existing launch and verify only that launch updates while others remain unchanged.
- [ ] 4.4 Check the browser console for warnings or errors during the scenarios above.

## Workload / PR Boundary

- Mode: single PR
- Current work unit: Unit 1 — Fix stale-closure dependencies in `ProductLaunch.tsx`
- Boundary: dependency-only fix plus regression test; manual scenarios excluded
- Estimated review budget impact: ~25–45 changed lines (within 400-line budget)

## Next Recommended

`sdd-verify` — complete the pending manual scenarios and run final acceptance checks before archive/branch-pr.

## Risks

- Manual browser scenarios were not executed in this environment; they must be verified before release.
- Unrelated modified files (`.atl/skill-registry.md`, `.npmrc`) are present in the working tree and must be excluded from the bugfix PR.
- Adding `launches`/`setLaunches` to dependencies increases callback recreation, but child components already received non-memoized handlers, so re-render behavior should not change meaningfully.
