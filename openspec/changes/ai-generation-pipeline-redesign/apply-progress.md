# Apply Progress: AI Generation Pipeline Redesign

**Status:** `in_progress`
**Current PR Slice:** 1 / 6 — Model upgrade + market study
**Mode:** Strict TDD

## What was done in this slice

### Task 1.1 — Model upgrade for creative text generation
- [x] Updated `GeminiTextProvider.ts` to default to `model: 'gemini-3.1-thinking'` and `temperature: 0.7` only when the caller omits them.
- [x] Updated `LaunchAiService.regeneratePiece` to call the provider with `model: 'gemini-3.1-thinking'`, `temperature: 0.7`, and `responseFormat: 'json'`.
- [x] Added `src/infrastructure/ai/providers/GeminiTextProvider.test.ts` with unit tests for default vs. explicit model/temperature, maxTokens default, field pass-through, thoughts, and error handling.
- [x] Updated `LaunchAiService.test.ts` to assert `regeneratePiece` uses the upgraded model/temperature.

### Task 1.2 — Market study generation
- [x] Added `marketAngle?: string` to `MarketInsight` in `src/types.ts`.
- [x] Updated `parseMarketInsight` in `src/application/ai/resultConverters.ts` to populate `marketAngle` from the parsed `Ángulo` field.
- [x] Added `validateMarketStudyOutput` to `src/application/ai/studioSchema.ts` (validates non-empty insight and non-empty `marketAngle`).
- [x] Implemented `LaunchAiService.generateMarketStudy(launch, analysis, onProgress)`:
  - Loads the existing `mercado` prompt.
  - Sends the request with `model: 'gemini-3.1-thinking'` and `temperature: 0.7`.
  - Parses the text with `parseMarketInsight`.
  - Validates `marketInsight` + `marketAngle` and throws `AiValidationError` on failure.
  - Forwards up to 4 reference images.
  - Emits progress events.
- [x] Updated `fillPrompt` to prefer `launch.marketInsight.marketAngle` for the `{{marketAngle}}` placeholder.
- [x] Updated `public/ai-prompts/market-study.md` to label `Ángulo` as `marketAngle` and mark it as mandatory.
- [x] Added tests in `LaunchAiService.test.ts`, `resultConverters.test.ts`, and `studioSchema.test.ts` (RED → GREEN).

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 1.1 Provider defaults | `src/infrastructure/ai/providers/GeminiTextProvider.test.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |
| 1.1 regeneratePiece model/temp | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 27/27 | ✅ Written | ✅ Passed | ✅ Part of existing suite | ✅ Clean |
| 1.2 parseMarketInsight marketAngle | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 50/50 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 1.2 validateMarketStudyOutput | `src/application/ai/studioSchema.test.ts` | Unit | ✅ 30/30 | ✅ Written | ✅ Passed | ✅ 4 cases | ✅ Clean |
| 1.2 generateMarketStudy | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 27/27 | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |

## Verification

- `pnpm test` — 280 tests passing (25 test files).
- `pnpm lint` (`tsc --noEmit`) — passing.
- `pnpm build` — passing.

## What remains (next slices)

- [ ] **PR Slice 2:** Naming editor wiring (`generateNaming`, `NamingEditor` ≤ 7-word validation, tests).
- [ ] **PR Slice 3:** Assets rewrite (`generateAssets`, `mergeAiItems`, parsers, tests).
- [ ] **PR Slice 4:** Landing rewrite (`generateLanding`, parsers, tests).
- [ ] **PR Slice 5:** Covers + reference-image forwarding (bilingual prompts, `ImageGenerationService` 4-image cap, tests).
- [ ] **PR Slice 6:** UI orchestration wiring (`ProductLaunch.tsx` four-stage flow, stage locking, toasts, tests).

## Risks

1. **Provider default change scope:** `GeminiTextProvider` now defaults every caller to `gemini-3.1-thinking` / `0.7`. Existing callers that rely on the previous implicit default may behave differently; this slice intentionally keeps `generateStage` and `generateStudio` untouched, but future slices must audit all consumers.
2. **`marketAngle` duplication with `sellingAngle`:** `parseMarketInsight` sets both fields to the same value to keep existing `{{marketAngle}}` and legacy `{{sellingAngle}}` placeholders working. A future refactor should consolidate to one source of truth.
3. **`generateMarketStudy` image handling duplicates `generateStage`:** Both methods filter and cap reference images independently. When the legacy `generateStage` is removed, this duplication will disappear.

## Deviations from design

None — implementation matches design for PR Slice 1.

## Issues found

None.
