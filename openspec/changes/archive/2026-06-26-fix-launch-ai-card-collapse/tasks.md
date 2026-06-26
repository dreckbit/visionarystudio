# Tasks: Fix Launch AI Card Collapse

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~25–45 |
| 400-line budget risk | Low |
| Chained PRs recommended | No |
| Suggested split | Single PR |
| Delivery strategy | auto-chain |
| Chain strategy | pending |

Decision needed before apply: No
Chained PRs recommended: No
Chain strategy: pending
400-line budget risk: Low

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Fix stale-closure dependencies in `ProductLaunch.tsx` | PR 1 | Single self-contained bugfix; includes lint/build verification |

## Phase 1: Audit

- [x] 1.1 Open `src/components/ProductLaunch.tsx` and locate the custom `setLaunches` dispatcher definition.
- [x] 1.2 List every `useCallback` that reads or calls `setLaunches`; confirm the 11 consumers identified in the design.
- [x] 1.3 Record each callback's current dependency array and whether `launches` is already present.

## Phase 2: Dependency Fix

- [x] 2.1 Add `setLaunches` to the dependency array of every `useCallback` that calls the dispatcher.
- [x] 2.2 Add `launches` to the dependency array where it is missing (`handleDeleteLaunch`, `handleGenerateAllAi`, `handleGenerateStageAi`, `handleSaveAiContent`).
- [x] 2.3 Keep callback bodies unchanged; this is a dependency-only fix.

## Phase 3: Verification

- [x] 3.1 Run `pnpm lint` and confirm no React Hook exhaustive-deps warnings in `src/components/ProductLaunch.tsx`.
- [x] 3.2 Run `pnpm test` and confirm no regressions in `ProductLaunch` related tests.
- [x] 3.3 Run `pnpm build` and confirm the production build succeeds.

## Phase 4: Manual Scenarios

- [ ] 4.1 Expand a product card in a substage, click "Generar con IA", and verify the card stays expanded after generation completes.
- [ ] 4.2 Delete a launch and verify the remaining launches stay visible and expanded cards do not collapse.
- [ ] 4.3 Regenerate AI content for an existing launch and verify only that launch updates while others remain unchanged.
- [ ] 4.4 Check the browser console for warnings or errors during the scenarios above.
