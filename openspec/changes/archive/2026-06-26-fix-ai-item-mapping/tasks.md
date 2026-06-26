# Tasks: Fix AI Item Mapping in Launch Stages

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 350–450 |
| 400-line budget risk | Medium |
| Chained PRs recommended | No |
| Suggested split | Single PR |
| Delivery strategy | auto-chain |
| Chain strategy | pending |

Decision needed before apply: No
Chained PRs recommended: No
Chain strategy: pending
400-line budget risk: Medium

## Phase 1: Foundation

- [x] 1.1 Add `normalizeTitle` helper in `src/application/ai/resultConverters.ts` that strips case, accents, and non-alphanumeric noise.
- [x] 1.2 Add `mergeAiItems` type signature in `src/application/ai/resultConverters.ts` accepting existing/generated items and an optional `targetItemId`.

## Phase 2: Core Mapping (TDD)

- [x] 2.1 RED: Add failing tests for `mergeAiItems` covering title match, repeated generation, rename survival, `mercado` single-item update, and unmatched append.
- [x] 2.2 GREEN: Implement `mergeAiItems` so it preserves `description`, updates `aiContent`/stage fields, and falls back to `targetItemId` or appends `source: 'ai'` items.
- [x] 2.3 RED: Add failing test for `assetsResultToItems` parsing a single-angle response into `scene`, `sampleContext`, and `script`.
- [x] 2.4 GREEN: Update `assetsResultToItems` to parse one-angle responses without forcing multi-angle split.
- [x] 2.5 REFACTOR: Remove duplicated matching logic and keep converters focused on parsing.

## Phase 3: Service & Presentation Wiring

- [x] 3.1 Add `generateStageItem(stage, item, launch, analysis, onProgress?)` to `src/application/ai/LaunchAiService.ts`, reusing the stage prompt with an appended item-scoping instruction.
- [x] 3.2 Add `handleGenerateStageItem` callback and `onGenerateAiItem` prop plumbing in `src/components/ProductLaunch.tsx`.
- [x] 3.3 Wire `StageItemRow` "Generar" button to `onGenerateAiItem` while leaving the stage header button on full-stage generation.
- [x] 3.4 Replace `upsertAiItems` with `mergeAiItems` in `applyAiResultToStage`; add `applySingleAiResultToStage` for per-item results.

## Phase 4: Testing & Verification

- [x] 4.1 Add tests for `LaunchAiService.generateStageItem` asserting the prompt contains the item description and scoping instruction.
- [x] 4.2 Run `pnpm test` and `pnpm build`; fix type errors or test regressions.
- [x] 4.3 Manual check: per-item "Generar" updates only the clicked item; stage header "Generar" still regenerates the whole stage.
