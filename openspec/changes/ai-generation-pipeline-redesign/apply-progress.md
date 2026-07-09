# Apply Progress: AI Generation Pipeline Redesign

**Status:** `complete`
**Current PR Slice:** 6 / 6 — UI orchestration wiring complete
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
  - Sends request with `model: 'gemini-3.1-pro-preview'` and `temperature: 0.7`.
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
  - Sends request with `model: 'gemini-3.1-pro-preview'` and `temperature: 0.7`.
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

## What was done in this slice

### Task 4.1 — `generateLanding` service method, parser, and prompt
- [x] Added `parseLandingOutput` to `src/application/ai/resultConverters.ts` as a thin wrapper over the existing `landingResultToItems` splitter, keeping the parsing surface consistent with the other stage parsers.
- [x] Implemented `LaunchAiService.generateLanding(launch, analysis, onProgress)`:
  - Loads the existing `landing` prompt.
  - Sends request with `model: 'gemini-3.1-pro-preview'` and `temperature: 0.7`.
  - Injects `chosenName`, `chosenPromise`, and `marketInsight.*` fields via `fillPrompt`.
  - Forwards up to 4 reference images, consistent with the other visual stages.
  - Parses output with `parseLandingOutput` into `LaunchStageItem[]`.
  - Validates that at least 2 sections are returned; throws `AiValidationError` on empty or single-section output.
  - Emits progress events.
- [x] Updated `public/ai-prompts/landing-page.md`:
  - Added a prominent "Contexto estratégico consolidado" section that surfaces `{{chosenName}}` and `{{chosenPromise}}` as north-star inputs.
  - Referenced `{{marketAngle}}`, `{{painPoint}}`, `{{dreamOutcome}}`, `{{buyerAvatar}}`, `{{fears}}`, `{{objections}}`, and `{{verdict}}`.
  - Required every section to resonate with `{{chosenPromise}}` and for `{{chosenName}}` to appear naturally in the headline, CTAs, and closing.
- [x] Added tests in `src/application/ai/LaunchAiService.test.ts`:
  - Correct model/temperature.
  - Prompt includes chosen name, promise, and market insight variables.
  - Response is parsed into at least 2 landing sections.
  - Empty / single-section responses throw `AiValidationError`.
  - Progress events are emitted.
- [x] Added tests in `src/application/ai/resultConverters.test.ts` for `parseLandingOutput` (sections, chosen-name preservation, fallback).

### Task 4.2 — Merge/replace verification
- [x] Repeated generation and single-substage updates for landing are handled by the existing `mergeAiItems` helper and `generateStageItem` path, both already covered by tests.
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
| 4.1 parseLandingOutput | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 59/59 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 4.1 generateLanding | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 43/43 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| 4.1 prompt update | `public/ai-prompts/landing-page.md` | Prompt | N/A | N/A | N/A | ➖ Verified via service test | ➖ N/A |
| 4.2 merge verification | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 59/59 | ✅ Existing | ✅ Passed | ✅ Existing cases | ✅ Clean |

## Verification

- `pnpm test` — 308 tests passing (25 test files).
- `pnpm lint` (`tsc --noEmit`) — passing.
- `pnpm build` — passing.

## What was done in this slice

### Task 5.1 — `generateCovers` service method, parser, validator, and prompt

- [x] Added `GeneratedCoverSpec` to `src/types.ts` as a `StudioCoverSpec` with mandatory `imagePromptEn`.
- [x] Added `parseCoversOutput` to `src/application/ai/resultConverters.ts`:
  - Splits the raw covers stage output by `### 🖼️ Cover -` headers.
  - Extracts `angle`, `trigger`, `composition`, `headline`, and bilingual `imagePrompt` (ES/EN).
  - Only returns complete, structurally valid covers.
- [x] Added `validateCoversOutput` to `src/application/ai/studioSchema.ts`:
  - Requires exactly 5 covers.
  - Validates canonical `COVER_ANGLES` and composition A–E.
  - Enforces non-empty trigger, non-empty headline, and headline ≤ 5 words.
  - Requires both `imagePrompt` and `imagePromptEn`.
  - Returns `{ ok, field }` shape consistent with existing validators.
- [x] Implemented `LaunchAiService.generateCovers(launch, analysis, onProgress)`:
  - Loads the existing `covers` prompt.
  - Calls `GeminiTextProvider` with `model: 'gemini-3.1-pro-preview'` and `temperature: 0.7`.
  - Forwards up to 4 reference images after filtering for `data:image/` URLs.
  - Parses the response with `parseCoversOutput` and validates with `validateCoversOutput`.
  - Throws `AiValidationError` on structural failure, preserving prior successful stages.
  - Emits progress events.
- [x] Updated `public/ai-prompts/covers-generic.md`:
  - Made visual analysis of reference images explicit and mandatory before writing prompts.
  - Added a rule tying every cover to its own angle and the consolidated `{{marketAngle}}`.
  - Added few-shot examples adapted from `public/ia_prompt/SISTEMA_MAESTRO_MARKETING_ECOM.md` for three angles/products.
  - Changed the delivery format to output `**Prompt para generar la imagen (ES):**` and `**Prompt para generar la imagen (EN):**`.
- [x] Added tests in `src/application/ai/LaunchAiService.test.ts`:
  - Correct model/temperature.
  - Prompt includes `chosenName`, `chosenPromise`, and `marketAngle`.
  - Forwards ≤ 4 reference images.
  - Parses 5 bilingual cover specs.
  - Validation errors for count, headline length, and missing EN prompt.
  - Progress events and provider error propagation.
- [x] Added tests in `src/application/ai/resultConverters.test.ts` for `parseCoversOutput` (5 covers, no headers, missing fields).
- [x] Added tests in `src/application/ai/studioSchema.test.ts` for `validateCoversOutput` (valid, count, headline, missing EN, invalid angle/composition).

### Task 5.2 — Reference-image cap, filtering, and EN prompt forwarding

- [x] Updated `ImageGenerationService.generate` in `src/application/ai-image/ImageGenerationService.ts`:
  - Filters `sourceImages` to keep only strings starting with `data:image/`.
  - Caps the result at 4 images before forwarding to the provider.
- [x] Created `src/application/ai-image/ImageGenerationService.test.ts`:
  - Caps to 4 and drops non-image data URLs.
  - Keeps valid images and rejects PDF/text data URLs.
  - Handles empty arrays and provider responses.
- [x] Updated `ImageGenerationModal` in `src/presentation/ai-image/components/ImageGenerationModal.tsx`:
  - `extractImagePrompt` now prefers the `(EN)` prompt block and falls back to the legacy single block.
  - Exported the helper for direct testing.
- [x] Added tests in `src/presentation/ai-image/components/ImageGenerationModal.test.tsx`:
  - Direct assertions on `extractImagePrompt` for EN preference, legacy fallback, and null.
  - UI assertion that the displayed cover prompt is the English one.

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 5.1 parseCoversOutput | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 59/59 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 5.1 validateCoversOutput | `src/application/ai/studioSchema.test.ts` | Unit | ✅ 39/39 | ✅ Written | ✅ Passed | ✅ 7 cases | ✅ Clean |
| 5.1 generateCovers | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 49/49 | ✅ Written | ✅ Passed | ✅ 9 cases | ✅ Clean |
| 5.1 prompt update | `public/ai-prompts/covers-generic.md` | Prompt | N/A | N/A | N/A | ➖ Verified via service test | ➖ N/A |
| 5.2 ImageGenerationService cap/filter | `src/application/ai-image/ImageGenerationService.test.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 5.2 extractImagePrompt EN | `src/presentation/ai-image/components/ImageGenerationModal.test.tsx` | Component | ✅ 2/2 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |

## Verification

- `pnpm test` — 336 tests passing (26 test files).
- `pnpm lint` (`tsc --noEmit`) — passing.
- `pnpm build` — passing.

## What was done in this slice

### Task 6.1 — UI orchestration wiring for the four-stage pipeline

- [x] Added `data-testid={`stage-${stage.type}`}` to `StageSection` in `src/components/ProductLaunch.tsx` so tests can target each stage card.
- [x] Disabled the stage-level **Generar** button when the stage is blocked (`disabled={isGenerating || blocked}`).
- [x] Passed `disabled={blocked}` into `NamingEditor` and disabled its internal **Generar Naming con IA** button when blocked.
- [x] Removed the top-level **Generar Estudio Completo** / **Generar con IA** button and the unused `USE_UNIFIED_STUDIO` feature flag from `ProductLaunch.tsx`.
- [x] Wired `StageSection` to `handleGeneratePipelineStage`, which dispatches to the correct per-stage handler:
  - `mercado` → `handleGenerateMarketStudy`
  - `naming` → `handleGenerateNaming`
  - `assets` → `handleGenerateAssets`
  - `landing` → `handleGenerateLanding`
  - `covers` → `handleGenerateCovers`
- [x] Removed the now-unused `handleGenerateAllAi`, `handleGenerateStudio`, and `handleGenerateStageAi` callbacks.
- [x] Updated `src/components/ProductLaunch.deps.test.ts`:
  - Split callbacks into `consumersRequiringSetLaunches` and `consumersReadingLaunches` to reflect the new pipeline handlers that only need the current dispatcher, not the `launches` array.
  - Added new handlers (`handleGenerateMarketStudy`, `handleGenerateNaming`, `handleGenerateAssets`, `handleGenerateLanding`, `handleGenerateCovers`, `handleUpdateLaunch`) and removed deleted ones.

### Task 6.2 — Component tests for the pipeline flow

- [x] Added `src/components/ProductLaunch.test.tsx` scenarios covering:
  - Market-study generation persists `marketInsight` and completes the `mercado` stage.
  - Naming generation is disabled until the `mercado` stage is completed.
  - Naming generation produces 5 options and pauses the stage until the user accepts a name/promise.
  - `assets` and `landing` generation are disabled until naming is accepted.
  - `assets` and `landing` generation are enabled after naming is accepted.
  - `assets` generation applies parsed items to the assets stage.
  - `landing` generation applies parsed items to the landing stage.
  - `covers` generation is disabled until both `assets` and `landing` have AI content.
  - `covers` generation is enabled once `assets` and `landing` have AI content.
  - `covers` generation applies bilingual prompts to the covers stage.
  - Validation errors from the pipeline stage propagate as error toasts.
- [x] Mocked `LaunchAiService` with a class-based `mockImplementation` so `new LaunchAiService(...)` works in component tests.
- [x] Added a local `expectDisabled` helper to avoid relying on `@testing-library/jest-dom` matchers that are not installed.

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 6.1 stage locking / disabled states | `src/components/ProductLaunch.test.tsx` | Component | ✅ 15/15 | ✅ Written | ✅ Passed | ✅ 4 cases | ✅ Clean |
| 6.1 pipeline dispatch wiring | `src/components/ProductLaunch.test.tsx` | Component | ✅ 15/15 | ✅ Written | ✅ Passed | ✅ 4 cases | ✅ Clean |
| 6.1 deps test update | `src/components/ProductLaunch.deps.test.ts` | Static | ✅ 26/26 | ✅ Written | ✅ Passed | ✅ Split lists | ✅ Clean |
| 6.2 validation error toast | `src/components/ProductLaunch.test.tsx` | Component | ✅ 15/15 | ✅ Written | ✅ Passed | ✅ Single | ✅ Clean |

## Verification

- `pnpm test` — 349 tests passing (26 test files).
- `pnpm lint` (`tsc --noEmit`) — passing.
- `pnpm build` — passing.

## What remains (next slices)

- [x] All PR slices complete.

## Risks

1. **Prompt output relies on the model following the bilingual format:** if the model returns a single-language prompt, `parseCoversOutput` skips the cover and validation fails. The prompt instructions and examples are explicit, but model non-conformance remains the main failure mode.
2. **English prompt quality depends on the Spanish prompt:** the parser forwards the EN block verbatim to Gemini Image; there is no additional translation layer, so a weak English prompt will produce weak images.
3. **Reference-image cap is centralized only in `ImageGenerationService`:** callers such as `generateCovers` also filter images, but the definitive 4-image limit lives in the image service. If a new caller bypasses the service, the cap could be violated.

## Deviations from design

- The design listed `generateCovers` returning `StudioCoverSpec[]`. We introduced `GeneratedCoverSpec` in `src/types.ts` to make `imagePromptEn` required for the per-stage pipeline while keeping `StudioCoverSpec` backward-compatible for the unified-studio path.

## Issues found

- None.
