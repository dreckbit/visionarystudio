# Design: Fix Launch AI Card Collapse

## Technical Approach

`ProductLaunchPanel` uses a custom `setLaunches` dispatcher that, in controlled mode, unwraps functional updaters against the current `launches` prop before calling `onLaunchesChange`. Because that dispatcher is recreated every time `launches` changes, any `useCallback` that omits it from its dependency array captures a stale dispatcher that closes over an older (often empty) `launches` array.

The fix is a dependency-only change: include `setLaunches` (and `launches` where it is not already present) in every `useCallback` that calls the dispatcher. This guarantees each callback closes over the latest dispatcher and the latest launch array, so AI generation and deletion updates preserve the in-memory list instead of overwriting it with `[]`.

A future refactor can stabilize `setLaunches` with `useRef`, but that is intentionally out of scope for this bugfix.

## Architecture Decisions

| Decision | Alternatives | Rationale |
|----------|--------------|-----------|
| Add missing `useCallback` dependencies only (Approach A) | B. Stabilize `setLaunches` with `useRef` (follow-up); C. Remove custom dispatcher (larger refactor) | Minimal, pattern-aligned fix. Matches the current codebase and the explicit out-of-scope guidance in the spec. |
| Audit every `setLaunches` consumer, not just the four reported | Fix only `handleGenerateAllAi`, `handleGenerateStageAi`, `handleSaveAiContent`, and `handleDeleteLaunch` | Prevents the same stale-closure class from regressing and satisfies exhaustive-deps linting across the file. |
| Keep callback recreation cost acceptable | Try to memoize children to avoid re-renders | Children already receive non-memoized handlers; adding `setLaunches` does not change re-render behavior meaningfully. Measure only if profiles regress. |

## Data Flow

```
User clicks "Generar con IA"
  ↓
handleGenerateStageAi / handleGenerateAllAi (now with fresh closure)
  ↓
aiService.generateStage / generateAll
  ↓
applyAiResultToStage / applyAiResultsToStages
  ↓
saveLaunch(updated) → IndexedDB
  ↓
setLaunches(prev => prev.map(...)) → onLaunchesChange → useLaunches
  ↓
launches state updates → ProductLaunchPanel re-renders with card still expanded
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/components/ProductLaunch.tsx` | Modify | Add `setLaunches` (and `launches` where missing) to the dependency arrays of all `useCallback` hooks that call the dispatcher. |

### Exact dependency updates

| Callback | Line | Current deps | New deps |
|----------|------|--------------|----------|
| `handleToggleItem` | ~1036 | `[launches, expandedId]` | `[launches, expandedId, setLaunches]` |
| `handleUpdateItem` | ~1081 | `[launches, expandedId]` | `[launches, expandedId, setLaunches]` |
| `handleDeleteItem` | ~1113 | `[launches, expandedId]` | `[launches, expandedId, setLaunches]` |
| `handleUpdateStage` | ~1130 | `[launches, expandedId]` | `[launches, expandedId, setLaunches]` |
| `handleChangeStatus` | ~1145 | `[launches, expandedId]` | `[launches, expandedId, setLaunches]` |
| `handleDeleteLaunch` | ~1168 | `[expandedId]` | `[expandedId, launches, setLaunches]` |
| `handleUpdateAdAccount` | ~1176 | `[launches]` | `[launches, setLaunches]` |
| `handleGenerateAllAi` | ~1194 | `[aiService, getAnalysisForLaunch, onShowToast]` | `[aiService, getAnalysisForLaunch, launches, onShowToast, setLaunches]` |
| `handleGenerateStageAi` | ~1233 | `[aiService, getAnalysisForLaunch, onShowToast]` | `[aiService, getAnalysisForLaunch, launches, onShowToast, setLaunches]` |
| `handleImageConfirm` | ~1297 | `[imageGenModal, launches, onShowToast]` | `[imageGenModal, launches, onShowToast, setLaunches]` |
| `handleSaveAiContent` | ~1324 | `[onShowToast]` | `[launches, onShowToast, setLaunches]` |

## Interfaces / Contracts

No new interfaces, types, or API contracts. The public props of `ProductLaunchPanel` remain unchanged.

## Testing Strategy

| Layer | What to test | Approach |
|-------|-------------|----------|
| Unit | Existing callback behavior | Run `pnpm test` to ensure no regressions in `ProductLaunch` tests. |
| Lint | Exhaustive deps | Run `pnpm lint` / `pnpm build`; confirm no React Hook dependency warnings in the affected file. |
| Manual | Card stays expanded after AI generation | 1. Expand a launch card. 2. Click "Generar con IA". 3. Wait for completion. 4. Verify the card is still expanded and the product is still listed. |
| Manual | Delete preserves remaining launches | Delete one launch and confirm the remaining launches stay visible and expanded cards do not collapse. |
| Manual | Regenerate AI content | Regenerate content for an existing launch and confirm only that launch updates. |

## Migration / Rollout

No migration required. `saveLaunch` persists independently to IndexedDB; the fix only affects in-memory state updates.

## Open Questions

None.
