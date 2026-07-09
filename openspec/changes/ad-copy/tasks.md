# Tasks: Ad Copy Stage

## Review Workload Forecast

| Field | Value |
|---|---|
| Estimated changed lines | ~950–1,150 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 → PR 3 |
| Delivery strategy | force-chained |
| Chain strategy | feature-branch-chain |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: feature-branch-chain
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | PR | Base | Lines |
|---|---|---|---|---|
| 1 | Types, schema, and migration | PR 1 | `feature/ad-copy` | ~250 |
| 2 | Prompts, service, and converters | PR 2 | PR 1 branch | ~350 |
| 3 | UI wiring and component tests | PR 3 | PR 2 branch | ~400 |

## Phase 1: Foundation (PR 1)

- [x] 1.1 Extend `src/types.ts`: add `'copy'` to types/stages, insert order-3 stage, add `metaCopy`/`tiktokCopy`/`adCopy`. (~25 lines, no deps. Tests: stage order, type shape.)
- [x] 1.2 Add `validateAdCopy` in `src/application/ai/studioSchema.ts` and wire into `validateStudio`. (~50 lines, deps: 1.1. Tests: valid/invalid angles/count/duplicates/empty.)
- [x] 1.3 Implement `migrateLaunchStages` and `loadLaunchesWithMigration` in `src/application/ai/studioMigration.ts`. (~80 lines, deps: 1.1. Tests: insert, renumber, preserve ids, idempotency.)
- [x] 1.4 Write RED tests for 1.1–1.3 before implementation. (`src/**/*.test.ts`, ~120 lines, deps: none.)

## Phase 2: AI Backend (PR 2)

- [ ] 2.1 Create `public/ai-prompts/ad-copy.md` with five `### 📝 Copy - {Angle}` sections. (~60 lines, deps: 1.1. Tests: file exists, format.)
- [ ] 2.2 Update `public/ai-prompts/studio-completo.md` with `adCopy` JSON array after `assets`. (~25 lines, deps: 1.1. Tests: prompt contains snippet.)
- [ ] 2.3 Map `'copy'` in `src/application/ai/promptLoaders.ts`. (~3 lines, deps: 1.1. Tests: loadPrompt('copy') resolves.)
- [ ] 2.4 Add `copyResultToItems`/`studioAdCopyToItems` and wire `fillStageFromStudio('copy')` in `src/application/ai/resultConverters.ts`. (~90 lines, deps: 1.1, 1.2. Tests: parser cases, studio mapping.)
- [ ] 2.5 Extend `src/application/ai/LaunchAiService.ts`: add copy stage, `generateCopy`, update labels/progress/instruction/image flag. (~80 lines, deps: 1.1, 2.3, 2.4. Tests: mocked generation.)
- [ ] 2.6 Write RED tests for 2.1–2.5 before implementation. (~100 lines, deps: 1.4.)

## Phase 3: UI Wiring (PR 3)

- [ ] 3.1 Add `AdCopyItemRow` to `src/components/ProductLaunch.tsx` with expandable Meta/TikTok textareas and per-angle "Generar". (~120 lines, deps: 1.1, 2.4. Tests: expand/collapse/edit.)
- [ ] 3.2 Update `ProductLaunch.tsx` dispatch points: `isStageBlocked`, `resultToItems`, `applyAiResultToStage`, generation handlers, save handler. (~90 lines, deps: 2.4, 2.5. Tests: blocked until assets, generation wires.)
- [ ] 3.3 Add `'copy'` support to `src/presentation/ai/LaunchAiModal.tsx`: sidebar, dropdown, initial selection, views. (~70 lines, deps: 1.1, 2.4. Tests: modal lists copy stage.)
- [ ] 3.4 Use `loadLaunchesWithMigration` in `src/presentation/launches/useLaunches.ts` and `ProductLaunch.tsx`. (~20 lines, deps: 1.3. Tests: migration runs on load.)
- [ ] 3.5 Write RED component tests for 3.1–3.4 before implementation. (~150 lines, deps: 2.6.)

## Phase 4: Verification

- [ ] 4.1 Run `pnpm test` and fix failures. (no new files, deps: all.)
- [ ] 4.2 Run `pnpm build` and fix type errors. (no new files, deps: 4.1.)
