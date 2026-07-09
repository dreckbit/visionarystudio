# Tasks: AI Generation Pipeline Redesign

## Review Workload Forecast

| Field | Value |
|---|---|
| Estimated changed lines | ~1,800 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Delivery strategy | force-chained |
| Chain strategy | feature-branch-chain |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: feature-branch-chain
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Base | Notes |
|---|---|---|---|
| 1 | Model + market study | `feature/ai-pipeline-redesign` | provider, service, prompt, tests |
| 2 | Naming editor wiring | PR 1 | service, editor, tests |
| 3 | Assets rewrite | PR 2 | service, mapping, tests |
| 4 | Landing rewrite | PR 3 | service, mapping, tests |
| 5 | Covers + image forwarding | PR 4 | prompts, image cap, tests |
| 6 | UI orchestration | PR 5 | wizard, locking, toasts, tests |

## PR Slice 1: Model upgrade + market study

- [x] 1.1 Update `src/infrastructure/ai/providers/GeminiTextProvider.ts` to default to `gemini-3.1-pro-preview` / `0.7` and update `regeneratePiece` in `src/application/ai/LaunchAiService.ts` to use the same model/temp with `responseFormat: 'json'`. Add/update tests.
- [x] 1.2 Add `marketInsight` / `marketAngle` to `src/types.ts`, add `validateMarketStudyOutput` to `src/application/ai/studioSchema.ts`, implement `generateMarketStudy` in `src/application/ai/LaunchAiService.ts`, and update `public/ai-prompts/market-study.md`. Add tests (RED→GREEN).

## PR Slice 2: Naming editor wiring

- [ ] 2.1 Add `NamingOption`, `chosenName`, `chosenPromise` to `src/types.ts`, add `validateNamingOutput` to `src/application/ai/studioSchema.ts`, implement `generateNaming` in `src/application/ai/LaunchAiService.ts`, and update `public/ai-prompts/naming-promise.md`. Add tests (RED→GREEN).
- [ ] 2.2 Update `NamingEditor` to enforce ≤ 7-word promise before accept, update its tests, and run `pnpm test` + `pnpm build`.

## PR Slice 3: Assets rewrite

- [x] 3.1 Add `parseAssetsOutput` and `mergeAiItems` to `src/application/ai/resultConverters.ts`, implement `generateAssets` in `src/application/ai/LaunchAiService.ts` with single-item regeneration support, and update `public/ai-prompts/assets-creativos.md`. Add tests (RED→GREEN).
- [x] 3.2 Verify repeated generation updates matched items only, single substage updates only the selected item, and `pnpm test` passes.

## PR Slice 4: Landing rewrite

- [x] 4.1 Add `parseLandingOutput` and reuse `mergeAiItems` in `src/application/ai/resultConverters.ts`, implement `generateLanding` in `src/application/ai/LaunchAiService.ts`, and update `public/ai-prompts/landing-page.md`. Add tests (RED→GREEN).
- [x] 4.2 Verify landing maps by title without duplication, single-substage edits work, and `pnpm test` passes.

## PR Slice 5: Covers + reference-image forwarding

- [x] 5.1 Add `imagePromptEn` to `StudioCoverSpec` in `src/types.ts`, add `validateCoversOutput` to `src/application/ai/studioSchema.ts`, implement `generateCovers` in `src/application/ai/LaunchAiService.ts`, and update `public/ai-prompts/covers-generic.md` with bilingual prompts and few-shot examples from `public/ia_prompt/SISTEMA_MAESTRO_MARKETING_ECOM.md`. Add tests (RED→GREEN).
- [x] 5.2 Cap `sourceImages` at 4 and reject non-image data URLs in `src/application/ai-image/ImageGenerationService.ts`, create `src/application/ai-image/ImageGenerationService.test.ts`, and verify the image model receives ≤ 4 images and `imagePrompt.en`; no auto-retry.

## PR Slice 6: UI orchestration wiring

- [ ] 6.1 Wire `src/components/ProductLaunch.tsx` to the four-stage pipeline, pause after naming until accepted, lock stages via `isStageBlocked`, dispatch Spanish toasts on failure, and wire `LaunchAiModal` buttons to each stage method with manual retry. Write failing component tests.
- [ ] 6.2 Update `src/components/ProductLaunch.test.tsx` to assert blocking, naming pause, toast routing, and no auto-retry. Run `pnpm test` and `pnpm build`.
