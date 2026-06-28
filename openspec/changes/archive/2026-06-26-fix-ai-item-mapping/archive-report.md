# Archive Report: fix-ai-item-mapping

## Summary

The SDD change `fix-ai-item-mapping` has been planned, implemented, verified, and archived. The implementation separates editable item titles (`description`) from AI-generated bodies (`aiContent`), merges AI stage output into existing items by normalized title, and adds per-item generation via `LaunchAiService.generateStageItem` and `ProductLaunch.tsx` wiring.

## Final State

| Phase | Status |
|-------|--------|
| Proposal | ✅ Done |
| Spec | ✅ Merged into main specs |
| Design | ✅ Done |
| Tasks | ✅ 14/14 complete |
| Apply | ✅ Done |
| Verify | ✅ PASS WITH WARNINGS |
| Archive | ✅ Done |

## Verification Verdict

**PASS WITH WARNINGS**

- `pnpm test`: 64/64 passed
- `pnpm build`: passed
- `tsc --noEmit`: passed
- CRITICAL issues: None

## Warnings

1. **Diff size exceeds review budget**: 461 changed lines (409 insertions / 52 deletions) vs. the 400-line guideline.
2. **Unrelated working-tree change**: `.npmrc` has a modification that is not part of this fix. It should be reverted or committed separately before merge.
3. **Partial automated coverage**: two acceptance scenarios are only partially covered by automated tests:
   - Single-assets-item UI path (`applySingleAiResultToStage` has no direct component/integration test).
   - Missing-analysis error-toast path for per-item generation.

## Spec Sync

| Domain | Main Spec | Action |
|--------|-----------|--------|
| `launches` | `openspec/specs/launches/spec.md` | Updated with requirements LM-1..LM-7 and IG-1..IG-6 from the `fix-ai-item-mapping` delta spec. Existing `fix-launch-ai-card-collapse` requirements were preserved. |

## Archive Contents

- `proposal.md` ✅
- `spec.md` ✅
- `design.md` ✅
- `tasks.md` ✅ (14/14 complete)
- `apply-progress.md` ✅
- `verify-report.md` ✅
- `archive-report.md` ✅ (this file)

## PR Recommendation

**Primary recommendation: `size:exception`**

The diff exceeds the 400-line budget by ~61 lines, but the change is functionally cohesive and has already been implemented and verified as a single unit. Splitting it now would require reworking commits and re-running verification with limited value.

**If the team prefers smaller review slices**, the change could be delivered as chained PRs:

1. **PR 1 — Core mapping & service**: `resultConverters.ts`, `resultConverters.test.ts`, `LaunchAiService.ts`, `LaunchAiService.test.ts`.
2. **PR 2 — UI wiring**: `ProductLaunch.tsx`, `ProductLaunch.deps.test.ts`.

Either path should revert the unrelated `.npmrc` change before merge and add the two missing targeted tests in a follow-up.

## Next Steps

1. Revert or commit separately the unrelated `.npmrc` change.
2. Decide between `size:exception` (single PR) or chained PRs.
3. Open the PR(s), referencing `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/` for the SDD audit trail.
4. Add targeted tests for `applySingleAiResultToStage` and the missing-analysis guard in `handleGenerateStageItem`.
5. After merge, monitor title-normalization collisions in production; switch to exact normalized equality or introduce `templateKey` matching if needed.

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Oversized diff slows review | Medium | Use `size:exception` label or split into chained PRs |
| Unrelated `.npmrc` change sneaks into commit | Low | Revert `.npmrc` before staging |
| Mutual-substring title matching over-matches similar angle names | Low | Monitor production; switch to exact normalized equality or `templateKey` if collisions appear |
| Per-item and missing-analysis paths lack direct automated tests | Low | Add targeted tests in follow-up |

## Traceability

| Artifact | Store | Location / Observation |
|----------|-------|------------------------|
| Proposal | Engram | `sdd/fix-ai-item-mapping/proposal` (#205) |
| Spec | Engram | `sdd/fix-ai-item-mapping/spec` (#206) |
| Design | Engram | `sdd/fix-ai-item-mapping/design` (#207) |
| Tasks | Engram | `sdd/fix-ai-item-mapping/tasks` (#208) |
| Apply Progress | Engram | `sdd/fix-ai-item-mapping/apply-progress` (#209) |
| Verify Report | Engram | `sdd/fix-ai-item-mapping/verify-report` (#210) |
| Archive Report | Engram | `sdd/fix-ai-item-mapping/archive-report` |
| Proposal | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/proposal.md` |
| Spec | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/spec.md` |
| Design | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/design.md` |
| Tasks | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/tasks.md` |
| Apply Progress | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/apply-progress.md` |
| Verify Report | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/verify-report.md` |
| Archive Report | OpenSpec | `openspec/changes/archive/2026-06-26-fix-ai-item-mapping/archive-report.md` |
| Main Spec | OpenSpec | `openspec/specs/launches/spec.md` |

## SDD Cycle Complete

The change has been fully planned, implemented, verified, and archived. Ready for the next change.
