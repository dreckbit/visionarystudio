# Apply Progress: Ad Copy Stage — PR 1 (Foundation) — Corrected

## Status

PR 1 corrected and ready for verify. Type-check, tests, and build all pass.
Diff reduced from 767 changed lines to ~645 by collapsing redundant test
cases and keeping fixtures minimal.

## Completed Tasks

- [x] 1.1 Extend `src/types.ts`
- [x] 1.2 Add `validateAdCopy` and wire into `validateStudio`
- [x] 1.3 Implement `migrateLaunchStages` / `loadLaunchesWithMigration`
- [x] 1.4 Write RED tests for 1.1–1.3

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 1.1 | `src/types.test.ts` | Unit | 370/370 baseline | Written first | Passed | 2 order cases + 4 shape cases | Collapsed redundant assertions |
| 1.2 | `src/application/ai/studioSchema.test.ts` | Unit | 46/46 baseline | Written first | Passed | 6 cases (count, enum, dup, empty meta/tiktok, malformed) | Collapsed duplicate assertions |
| 1.3 | `src/application/ai/studioMigration.test.ts` | Unit | 15/15 baseline | Written first | Passed | 4 cases (insert+renumber, preserve fields, no overwrite, idempotency) | Collapsed overlapping cases |

### Test Summary

- **Total new tests written**: 24 (7 types + 10 schema + 7 migration)
- **Total suite tests passing**: 389 frontend + 28 backend
- **Layers used**: Unit only
- **Approval tests**: None — no refactoring tasks
- **Pure functions created**: `validateAdCopy`, `migrateLaunchStages`, `loadLaunchesWithMigration`

## Files Changed

| File | Action | What Was Done |
|------|--------|---------------|
| `src/types.ts` | Modified | Added `'copy'` to `LaunchStageType`; inserted `copy` stage at order 3 in `LAUNCH_STAGES`; added `COPY_ANGLES`; added `metaCopy`/`tiktokCopy` to `LaunchStageItem`; added `StudioAdCopyAngle`; made `adCopy` optional in `UnifiedStudio` and `copy` optional in `AiGeneratedContent` for PR1 backward compatibility. |
| `src/types.test.ts` | Created | Tests for stage ordering and ad-copy type shapes. |
| `src/application/ai/studioSchema.ts` | Modified | Added `validateAdCopy`; wired into `validateStudio` after `validateAssets`. |
| `src/application/ai/studioSchema.test.ts` | Modified | Added `validateAdCopy` tests and `parseAndValidateStudio` adCopy section; kept `buildValidStudio` fixture minimal. |
| `src/application/ai/studioMigration.ts` | Modified | Added `migrateLaunchStages` and `loadLaunchesWithMigration`; imports `getLaunches` from `@/db`. |
| `src/application/ai/studioMigration.test.ts` | Modified | Added `migrateLaunchStages` and `loadLaunchesWithMigration` tests; updated `buildAiResults` to include `copy`; mocked `@/db`. |
| `src/application/ai/LaunchAiService.test.ts` | Modified | Updated `buildStudioJson` fixtures to include the optional `adCopy` array. |
| `src/presentation/launches/useLaunches.ts` | Modified | Replaced raw `getLaunches` with `loadLaunchesWithMigration`; kept `migrateLegacyAiResults`. |
| `src/components/ProductLaunch.tsx` | Modified | Replaced raw `getLaunches` in uncontrolled load path with `loadLaunchesWithMigration`; removed unused `getLaunches` import. |
| `openspec/changes/ad-copy/tasks.md` | Created | Task breakdown for the ad-copy change. |

## Deviations from Design

1. **Base branch**: PR1 is branched from `redesign-ai-pipeline-slice-6-ui-orchestration` (not `main`) because `main` lacks the redesign prerequisites (`UnifiedStudio`, `studioSchema.ts`, `naming` stage, etc.).

2. **Backward-compatible types for PR1**: To keep `tsc --noEmit` passing without touching PR2/PR3 files (`LaunchAiService.ts`, `promptLoaders.ts`, `LaunchAiModal.tsx`, etc.), PR1 leaves `'copy'` out of `LaunchAiStage` and makes `AiGeneratedContent.copy` and `UnifiedStudio.adCopy` optional. The schema validator still rejects missing `adCopy`, so AI output is strictly enforced; PR2 will promote these fields to required once the generation paths are wired.

3. **`StudioPieceType`/`StudioPiecePatch`**: Not extended in PR1. Copy-specific piece regeneration is part of PR2/PR3.

4. **SDD/config artifacts**: `.atl/skill-registry.md` and `openspec/config.yaml` changes from `sdd-init` were reverted to keep PR1 focused on code+tests. `openspec/changes/ad-copy/{proposal,spec,design}.md` remain untracked per project convention.

## Issues Found

None.

## Blockers

None.

## Verification

- `pnpm test`: 389/389 passing
- `cd server && pnpm test`: 28/28 passing
- `pnpm build`: success
- `npx tsc --noEmit`: success

## Remaining Work

- Phase 2 (PR 2): prompts, service, converters.
- Phase 3 (PR 3): UI wiring and component tests.
- Phase 4: final verification.

## Commits

1. `feat(types): add copy stage and ad-copy shapes`
2. `feat(schema): validate adCopy angles and wire into studio validator`
3. `feat(migration): insert copy stage on load and wire both data paths`
4. `docs(ad-copy): update apply-progress and tasks for PR1 foundation`

## PR Boundary

- Mode: feature-branch-chain (PR 1 targets `feature/ad-copy`, based on `redesign-ai-pipeline-slice-6-ui-orchestration`)
- Current work unit: PR 1 Foundation
- Estimated review budget impact: ~645 changed lines; still above the 400-line ideal but reduced from 767. The bulk is defensive tests and fixture updates required by strict TDD and type safety.
