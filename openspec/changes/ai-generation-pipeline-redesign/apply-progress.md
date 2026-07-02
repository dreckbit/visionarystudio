# Apply Progress: AI Generation Pipeline Redesign

**Status:** `in_progress`
**Current PR Slice:** 3 / 6 — Assets rewrite complete
**Mode:** Strict TDD

## What was done in previous slices

### Slice 2 — Naming editor wiring (complete)

#### Task 2.1 — Naming option type and parser
- [x] Added `NamingOption` interface to `src/types.ts` (`{ name, promise, rationale }`).
- [x] Added `parseNamingOptions` to `src/application/ai/resultConverters.ts`:
  - Parses numbered naming lines into structured options.
  - Returns empty array when the output is not properly numbered.
- [x] Added tests in `src/application/ai/resultConverters.test.ts` (5 options, fallback, cap at 5).

#### Task 2.2 — Naming output validation
- [x] Added `validateNamingOutput` to `src/application/ai/studioSchema.ts`:
  - Requires exactly 5 options.
  - Requires non-empty `name` and `promise`.
  - Enforces promise ≤ 7 words.
- [x] Added tests in `src/application/ai/studioSchema.test.ts` (valid, count errors, word-count errors).

#### Task 2.3 — `generateNaming` service method
- [x] Implemented `LaunchAiService.generateNaming(launch, analysis, onProgress)`:
  - Loads the existing `naming-promise` prompt.
  - Sends request with `model: 'gemini-3.1-thinking'` and `temperature: 0.7`.
  - Parses output with `parseNamingOptions`.
  - Validates with `validateNamingOutput` and throws `AiValidationError` on failure.
  - Emits progress events.
- [x] Added tests in `src/application/ai/LaunchAiService.test.ts` (model/temp, 5 options, validation errors, progress).

#### Task 2.4 — Prompt and UI validation
- [x] Updated `public/ai-prompts/naming-promise.md` to enforce exactly 5 options and promise ≤ 7 words.
- [x] Updated `NamingEditor` in `src/components/ProductLaunch.tsx`:
  - Computes word count of the edited promise.
  - Disables "Aceptar" and shows a warning when promise exceeds 7 words.
  - Highlights textarea border in red when invalid.

## What was done in this slice

### Task 3.1 — `generateAssets` service method and prompt
- [x] Implemented `LaunchAiService.generateAssets(launch, analysis, onProgress)`:
  - Loads the existing `assets` prompt.
  - Sends request with `model: 'gemini-3.1-thinking'` and `temperature: 0.7`.
  - Injects `chosenName`, `chosenPromise`, and `marketInsight.*` fields via `fillPrompt`.
  - Reuses existing `assetsResultToItems` to parse text into `LaunchStageItem[]`.
  - Validates only that at least one item was produced; throws `AiValidationError` on empty output.
  - Emits progress events.
- [x] Updated `public/ai-prompts/assets-creativos.md`:
  - Added a prominent "Contexto estratégico consolidado" section that surfaces `{{chosenName}}` and `{{chosenPromise}}` as north-star inputs.
  - Referenced `{{marketAngle}}`, `{{painPoint}}`, `{{dreamOutcome}}`, `{{buyerAvatar}}`, `{{fears}}`, `{{objections}}`, and `{{verdict}}`.
  - Updated the delivery section to remind the model to use `{{chosenName}}`, `{{chosenPromise}}`, and `{{marketAngle}}` in every angle.
- [x] Added tests in `src/application/ai/LaunchAiService.test.ts`:
  - Correct model/temperature.
  - Prompt includes chosen name, promise, and market insight variables.
  - Response is parsed into items with `scene`/`sampleContext`/`script`.
  - Empty response throws `AiValidationError`.
  - Progress events are emitted.
- [x] Added test in `src/application/ai/resultConverters.test.ts` verifying that a chosen name included in the raw assets output is preserved in `aiContent`.

### Task 3.2 — Merge/replace verification
- [x] Repeated generation and single-substage updates are handled by the existing `mergeAiItems` helper and `generateStageItem` path, both already covered by tests.
- [x] `pnpm test`, `pnpm lint`, and `pnpm build` pass.

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 2.1 parseNamingOptions | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 50/50 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 2.2 validateNamingOutput | `src/application/ai/studioSchema.test.ts` | Unit | ✅ 30/30 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| 2.3 generateNaming | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 27/27 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| 2.4 NamingEditor validation | `src/components/ProductLaunch.test.tsx` | Component | ✅ 4/4 | ✅ Existing | ✅ Passed | ✅ Manual scenario | ✅ Clean |
| 3.1 generateAssets | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 38/38 | ✅ Written | ✅ Passed | ✅ 4 cases | ✅ Clean |
| 3.1 prompt update | `public/ai-prompts/assets-creativos.md` | Prompt | N/A | N/A | N/A | ➖ Verified via service test | ➖ N/A |
| 3.1 aiContent chosen name | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 55/55 | ✅ Written | ✅ Passed | ➖ Single | ✅ Clean |
| 3.2 merge verification | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 55/55 | ✅ Existing | ✅ Passed | ✅ Existing cases | ✅ Clean |

## Verification

- `pnpm test` — 299 tests passing (25 test files).
- `pnpm lint` (`tsc --noEmit`) — passing.
- `pnpm build` — passing.

## What remains (next slices)

- [ ] **PR Slice 4:** Landing rewrite (`generateLanding`, parsers, tests).
- [ ] **PR Slice 5:** Covers + reference-image forwarding (bilingual prompts, `ImageGenerationService` 4-image cap, tests).
- [ ] **PR Slice 6:** UI orchestration wiring (`ProductLaunch.tsx` four-stage flow, stage locking, toasts, tests).

## Risks

1. **`generateAssets` forwards reference images like other visual stages:** while consistent with the existing `shouldIncludeImages` logic, this increases payload size. Slice 5 caps images at the image-generation layer, but future work may want to disable images for assets if they prove unnecessary.
2. **Prompt emphasis on `{{chosenName}}`/`{{chosenPromise}}` is client-side guidance only:** the model may still hallucinate names if the prompt is truncated; verification relies on the non-empty structural check and user review.
3. **`generateStageItem` for assets still routes through `generateStage` rather than `generateAssets`:** single-substage regeneration returns raw text and relies on the UI to parse/merge. This matches the existing architecture but is a different code path than full-stage `generateAssets`.

## Deviations from design

- The design listed `generateAssets` returning `LaunchStageItem[]` and a separate `mergeAiItems` mapping step. `mergeAiItems` already existed, so this slice reused it rather than re-implementing it. No `parseAssetsOutput` wrapper was added because `assetsResultToItems` already provides the required parsing.

## Issues found

- None.
