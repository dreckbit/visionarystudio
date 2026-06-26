# Proposal: Fix Launch AI card collapse / product disappearance

## Intent

Eliminate a stale-closure bug in `ProductLaunchPanel` where AI generation callbacks capture an empty launch list and, after saving generated content, overwrite the in-memory launch array with `[]`. This causes the expanded product card to collapse and the product to disappear until the next page reload.

## Scope

### In Scope
- Add missing `useCallback` dependencies for `setLaunches` and `launches` in AI generation and delete handlers inside `src/components/ProductLaunch.tsx`.
- Audit every consumer of the custom `setLaunches` dispatcher in the same file for the same stale-closure pattern.
- Verify the fix with the existing Vitest suite plus a focused manual check in the affected workflow.

### Out of Scope
- UI redesign or copy changes.
- Backend or AI service changes.
- New features (e.g., optimistic updates, undo, bulk generation).
- Refactoring the custom dispatcher into a ref-based or parent-functional-updater pattern (deferred to a follow-up).

## Capabilities

### New Capabilities
None. This is a targeted bug fix with no new behavioral capabilities.

### Modified Capabilities
None. Existing launch-management behavior remains unchanged; only callback closure correctness is corrected.

## Approach

Apply the minimal, pattern-aligned fix recommended by exploration:

1. Include `setLaunches` (and `launches` where read directly) in the dependency arrays of:
   - `handleGenerateAllAi`
   - `handleGenerateStageAi`
   - `handleSaveAiContent`
   - `handleDeleteLaunch`
2. Audit all other `setLaunches` call sites in `ProductLaunchPanel` for the same omission and correct any findings in the same pass.
3. Run `pnpm test` and `pnpm build` to confirm no regressions.

This keeps callback identities consistent with the latest controlled `launches` prop, preventing the updater from running against a stale empty array.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/components/ProductLaunch.tsx` | Modified | Fix `useCallback` dependencies for AI generation and delete handlers. |
| `src/presentation/launches/useLaunches.ts` | No code change | Will receive correct arrays through `onLaunchesChange`. |
| `src/db.ts` | No code change | Persistence already works; bug is in-memory only. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Callback recreation causes extra child re-renders. | Low | Child components already receive non-memoized handlers; React's default behavior absorbs this. Measure only if profiles show a regression. |
| Other stale-closure consumers are missed. | Medium | Explicit audit checklist of every `setLaunches` usage in `ProductLaunchPanel`. |
| Dependency addition triggers an infinite loop due to unstable `setLaunches`. | Low | `setLaunches` is recreated only when `launches` changes; the parent state machine is stable once loaded. Verify with tests. |

## Rollback Plan

1. Revert the commit or restore the pre-change `src/components/ProductLaunch.tsx`.
2. No data migration is needed: `saveLaunch` writes to IndexedDB independently, so persisted launches remain intact.
3. Verify rollback by reloading the page and confirming the original (buggy) behavior returns only if the revert is intentional.

## Dependencies

- Existing exploration artifact: `openspec/changes/fix-launch-ai-card-collapse/exploration.md`.
- Local dev environment with `pnpm test` and `pnpm build` passing.

## Success Criteria

- [ ] Clicking "Generar con IA" in a substage keeps the product card expanded.
- [ ] The product remains visible in the launch list immediately after generation completes.
- [ ] Generated AI content is reflected without requiring a page reload.
- [ ] Deleting a launch still updates the list correctly.
- [ ] `pnpm test` and `pnpm build` pass.
