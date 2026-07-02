# Apply Progress: AI Generation Pipeline Redesign

**Status:** `in_progress`
**Current PR Slice:** 2 / 6 — Naming editor wiring
**Mode:** Strict TDD

## What was done in this slice

### Task 2.1 — Naming option type and parser
- [x] Added `NamingOption` interface to `src/types.ts` (`{ name, promise, rationale }`).
- [x] Added `parseNamingOptions` to `src/application/ai/resultConverters.ts`:
  - Parses numbered naming lines into structured options.
  - Returns empty array when the output is not properly numbered.
- [x] Added tests in `src/application/ai/resultConverters.test.ts` (5 options, fallback, cap at 5).

### Task 2.2 — Naming output validation
- [x] Added `validateNamingOutput` to `src/application/ai/studioSchema.ts`:
  - Requires exactly 5 options.
  - Requires non-empty `name` and `promise`.
  - Enforces promise ≤ 7 words.
- [x] Added tests in `src/application/ai/studioSchema.test.ts` (valid, count errors, word-count errors).

### Task 2.3 — `generateNaming` service method
- [x] Implemented `LaunchAiService.generateNaming(launch, analysis, onProgress)`:
  - Loads the existing `naming-promise` prompt.
  - Sends request with `model: 'gemini-3.1-thinking'` and `temperature: 0.7`.
  - Parses output with `parseNamingOptions`.
  - Validates with `validateNamingOutput` and throws `AiValidationError` on failure.
  - Emits progress events.
- [x] Added tests in `src/application/ai/LaunchAiService.test.ts` (model/temp, 5 options, validation errors, progress).

### Task 2.4 — Prompt and UI validation
- [x] Updated `public/ai-prompts/naming-promise.md` to enforce exactly 5 options and promise ≤ 7 words.
- [x] Updated `NamingEditor` in `src/components/ProductLaunch.tsx`:
  - Computes word count of the edited promise.
  - Disables "Aceptar" and shows a warning when promise exceeds 7 words.
  - Highlights textarea border in red when invalid.

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 2.1 parseNamingOptions | `src/application/ai/resultConverters.test.ts` | Unit | ✅ 50/50 | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 2.2 validateNamingOutput | `src/application/ai/studioSchema.test.ts` | Unit | ✅ 30/30 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| 2.3 generateNaming | `src/application/ai/LaunchAiService.test.ts` | Unit | ✅ 27/27 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| 2.4 NamingEditor validation | `src/components/ProductLaunch.test.tsx` | Component | ✅ 4/4 | ✅ Existing | ✅ Passed | ✅ Manual scenario | ✅ Clean |

## Verification

- `pnpm test` — 293 tests passing (25 test files).
- `pnpm lint` (`tsc --noEmit`) — passing.
- `pnpm build` — passing.

## What remains (next slices)

- [ ] **PR Slice 3:** Assets rewrite (`generateAssets`, `mergeAiItems`, parsers, tests).
- [ ] **PR Slice 4:** Landing rewrite (`generateLanding`, parsers, tests).
- [ ] **PR Slice 5:** Covers + reference-image forwarding (bilingual prompts, `ImageGenerationService` 4-image cap, tests).
- [ ] **PR Slice 6:** UI orchestration wiring (`ProductLaunch.tsx` four-stage flow, stage locking, toasts, tests).

## Risks

1. **`NamingEditor` validation is client-side only:** A clever caller could bypass the 7-word check. The service-level `validateNamingOutput` already enforces the rule for AI output; future slices should add server-side validation if user-edited promises are persisted from other entry points.
2. **`parseNamingOptions` relies on `namingResultToItems`:** If the legacy parser changes behavior, naming extraction may break. Tests guard the current contract.
3. **UI state stays on the same branch as checkpointed work:** This branch inherits the large checkpoint commit, so the PR diff for Slice 2 will be relative to that baseline. Ensure the final PR targets the correct parent branch.

## Deviations from design

- None.

## Issues found

- Test initially used a 7-word promise for the "exceeds seven words" case; fixed to 8 words so validation correctly fails.
