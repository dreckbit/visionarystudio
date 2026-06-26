# Archive Report: fix-launch-ai-card-collapse

## Change Summary

| Field | Value |
|-------|-------|
| **Change name** | fix-launch-ai-card-collapse |
| **Archive date** | 2026-06-26 |
| **Final status** | `archived-with-warnings` |
| **Artifact mode** | hybrid |
| **Verify verdict** | `PASS WITH WARNINGS` |

## What Was Accomplished

- Fixed the stale-closure bug in `src/components/ProductLaunch.tsx` where AI generation and launch-mutation callbacks captured an empty or stale `launches` array.
- Added `setLaunches` (and `launches` where missing) to the dependency arrays of all 11 `useCallback` consumers of the custom dispatcher.
- Added a regression unit test (`src/components/ProductLaunch.deps.test.ts`) that asserts every `setLaunches` consumer closes over both `setLaunches` and `launches`.
- Automated verification passed:
  - `pnpm test`: 52 passed, 8 test files
  - `pnpm lint` / `tsc --noEmit`: no errors
  - `pnpm build`: production build succeeded
- The delta spec was promoted to the main specs source of truth under `openspec/specs/launches/spec.md`.

## Final State

| Phase | Engram topic_key | Observation ID | OpenSpec path | Status |
|-------|------------------|----------------|---------------|--------|
| Explore | `sdd/fix-launch-ai-card-collapse/explore` | #193 | `openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/exploration.md` | Reviewed |
| Proposal | `sdd/fix-launch-ai-card-collapse/proposal` | #194 | `openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/proposal.md` | Reviewed |
| Spec | `sdd/fix-launch-ai-card-collapse/spec` | #195 | `openspec/specs/launches/spec.md` | Merged to main specs |
| Design | `sdd/fix-launch-ai-card-collapse/design` | #196 | `openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/design.md` | Reviewed |
| Tasks | `sdd/fix-launch-ai-card-collapse/tasks` | #197 | `openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/tasks.md` | Automated tasks complete; manual scenarios intentionally unchecked |
| Apply progress | `sdd/fix-launch-ai-card-collapse/apply-progress` | #198 | `openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/apply-progress.md` | Completed |
| Verify report | `sdd/fix-launch-ai-card-collapse/verify-report` | #199 | `openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/verify-report.md` | `PASS WITH WARNINGS` |

**Implementation tasks completed:** 9/9 automated tasks complete; 4/4 manual browser scenarios pending.

## Spec Sync

| Domain | Action | Details |
|--------|--------|---------|
| `launches` | Created | Copied delta spec to `openspec/specs/launches/spec.md` as the first version of the domain spec. No existing main spec was overwritten. |

## Warnings and Merge Recommendations

1. **Manual browser scenarios are untested.** The verify report is `PASS WITH WARNINGS` because the headless environment cannot execute the four acceptance scenarios that require a real browser, AI service integration, and user interaction. These must be run in a staging/local environment before release.
2. **Exclude unrelated files from the PR.** The working tree contains pre-existing modifications in `.atl/skill-registry.md` and `.npmrc` that are not part of this bugfix and must not be committed with it.
3. **PR scope.** Include only:
   - `src/components/ProductLaunch.tsx`
   - `src/components/ProductLaunch.deps.test.ts`

## Files to Exclude from the PR

- `.atl/skill-registry.md`
- `.npmrc`

## Files Moved to Archive

The entire change folder was moved to:

```
openspec/changes/archive/2026-06-26-fix-launch-ai-card-collapse/
```

Contents:
- `archive-report.md`
- `proposal.md`
- `spec.md`
- `design.md`
- `tasks.md`
- `apply-progress.md`
- `verify-report.md`
- `exploration.md`

## Source of Truth Updated

The following spec now reflects the new behavior:
- `openspec/specs/launches/spec.md`

## Next Recommended Steps

1. Run the four manual browser scenarios listed in the verify report in a local/staging environment.
2. Confirm no console warnings or errors during AI generation, deletion, and regeneration workflows.
3. Create a feature branch and commit only the implementation files and regression test.
4. Open a pull request excluding `.atl/skill-registry.md` and `.npmrc`.
5. After merge, consider a follow-up refactor to stabilize `setLaunches` with `useRef` to eliminate the entire stale-closure class.

## Risks

- **Manual acceptance not verified.** The core user-visible behavior (card persistence after AI generation) has only indirect automated coverage via dependency checks. A runtime regression is unlikely but possible until manually confirmed.
- **PR scope pollution.** If unrelated files are accidentally committed, the PR may conflict with other automation or confuse reviewers.
- **Callback recreation.** Adding `launches` and `setLaunches` to dependency arrays increases callback recreation frequency. Child components already received non-memoized handlers, so re-render behavior should not change meaningfully, but this should be validated during manual testing.

## Intentional Archive Notes

This change was archived despite four unchecked manual-scenario tasks (tasks 4.1–4.4). The archive was approved because:
- The verify report contains no CRITICAL issues.
- All automated implementation and verification tasks are complete and passing.
- The manual scenarios cannot be executed in the current headless environment and were explicitly documented as untested in the verify report.
- The orchestrator requested closure of the SDD change with persistence of the final state.

This is an intentional `archived-with-warnings`; the manual scenarios remain the responsibility of the PR author/reviewer before release.

## SDD Cycle Complete

The change has been planned, implemented, verified, and archived. It is ready for manual acceptance and PR creation, with the warnings above noted.
