## Exploration: Fix Launch AI card collapse / product disappearance

### Current State

- `LaunchManager` owns launch state through `useLaunches` and passes it to `ProductLaunchPanel` in **controlled mode** (`launches`, `onLaunchesChange`, `onRefresh`).
- `ProductLaunchPanel` defines a custom dispatcher `setLaunches` that, when controlled, unwraps functional updaters using the current `launches` prop and forwards the result through `onLaunchesChange`.
- AI generation is triggered by:
  - `handleGenerateAllAi` — card-level "Generar con IA" button.
  - `handleGenerateStageAi` — stage-header "Generar" button and the per-item "Generar" button inside `StageItemRow` (added in commit `d89c379`).
- After the AI response returns, the handler saves the updated launch via `saveLaunch` and then calls `setLaunches(prev => prev.map(...))` to refresh the in-memory list.

### Root Cause

The AI generation callbacks (`handleGenerateStageAi`, `handleGenerateAllAi`) and `handleSaveAiContent` use `setLaunches` but do **not** include `setLaunches` or `launches` in their `useCallback` dependency arrays:

- `handleGenerateStageAi` deps: `[aiService, getAnalysisForLaunch, onShowToast]`
- `handleGenerateAllAi` deps: `[aiService, getAnalysisForLaunch, onShowToast]`
- `handleSaveAiContent` deps: `[onShowToast]`

Because `setLaunches` is recreated on every `launches` change and closes over the current `launches` array, the first captured `setLaunches` may close over an empty or stale launch list. This is especially likely because `aiService` is initialized in an effect that often resolves **before** `useLaunches` finishes loading the list from IndexedDB, so the callback is born while `launches` is still `[]`.

When generation finishes, the controlled-mode `setLaunches` runs the updater against that stale array:

```ts
setLaunches(prev => prev.map(l => l.id === updated.id ? updated : l));
```

If `prev` is the empty array captured at callback creation, the result is an empty array. That empty array is propagated through `onLaunchesChange` -> `useLaunches.setLaunches`, wiping the in-memory launch list. The consequences are:

1. `expandedLaunch` becomes `undefined` (no launch matches `expandedId`), so the expanded product card animates out.
2. The product is no longer in `filteredLaunches`, so it disappears from the list.
3. `saveLaunch(updated)` already succeeded independently, so the data is safe in IndexedDB and reappears after a page reload.

A similar dependency gap exists in `handleDeleteLaunch`, which also relies on `setLaunches` without declaring `launches`/`setLaunches` as a dependency.

### Affected Areas

- `src/components/ProductLaunch.tsx`
  - `setLaunches` custom dispatcher (line ~958)
  - `handleGenerateAllAi` (line ~1194)
  - `handleGenerateStageAi` (line ~1233)
  - `handleSaveAiContent` (line ~1324)
  - `handleDeleteLaunch` (line ~1168)
- `src/presentation/launches/useLaunches.ts`
  - `updateLaunches` receives the corrupted array and overwrites React state.
- `src/db.ts`
  - `saveLaunch` / `getLaunches` are not the cause; they correctly persist and reload the launch.

### Approaches

| Approach | Description | Pros | Cons | Effort |
|----------|-------------|------|------|--------|
| **A. Add missing `useCallback` dependencies** | Include `setLaunches` (or `launches`) in every callback that uses it. | Minimal, targeted fix; aligns with existing code style. | Easy to regress if future callbacks forget the dependency; callbacks re-created on every launch change. | Low |
| **B. Refactor `setLaunches` to use a ref** | Keep the latest `launches` in a `useRef` and read from the ref inside `setLaunches`, making the dispatcher stable and immune to stale closures. | Stable callback identities; fixes the whole class of bugs at once. | Slightly more boilerplate; deviates from the current custom-dispatcher pattern. | Medium |
| **C. Eliminate the custom dispatcher** | Call `onLaunchesChange` directly and always pass a functional updater, letting the parent `useState` provide the latest state. | Removes one layer of closure indirection. | Requires `onLaunchesChange` consumers to handle functions correctly; still needs access to current prop for controlled mode. | Medium |

### Recommendation

Use **Approach A** as the immediate fix because it is low-risk and matches the current patterns. Also add a short comment near `setLaunches` explaining why every consumer must list it as a dependency, or adopt **Approach B** in a follow-up refactor to prevent recurrence.

### Risks

- Adding `setLaunches` to dependency arrays will recreate callbacks on every launch list change. This is safe but may cause extra re-renders of child components if their props are not memoized.
- The same stale-closure pattern may exist in other handlers; a focused audit of all `setLaunches` consumers is recommended.
- `handleDeleteLaunch` has the same dependency gap and should be fixed in the same pass.

### Ready for Proposal

Yes. The next recommended SDD phase is `sdd-propose` to define the exact fix, test strategy, and rollback plan.
