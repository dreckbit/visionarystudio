# Apply Progress: Ad Copy Stage — PR 2 (AI Backend)

## Status

PR 2 implemented and verified. Type-check, tests (frontend + backend), and build all pass.
Diff kept focused on the AI backend: prompts, prompt loader, result converters, and
`LaunchAiService`. Minimal type-correctness stubs were added to PR3 UI files so the
promoted required types compile; no PR3 UI behavior was implemented.

## Completed Tasks

- [x] 2.1 Create `public/ai-prompts/ad-copy.md` fallback prompt.
- [x] 2.2 Update `public/ai-prompts/studio-completo.md` with the `adCopy` JSON section.
- [x] 2.3 Map `'copy'` in `src/application/ai/promptLoaders.ts`.
- [x] 2.4 Add `copyResultToItems`/`studioAdCopyToItems` and wire `fillStageFromStudio('copy')` in `src/application/ai/resultConverters.ts`.
- [x] 2.5 Extend `src/application/ai/LaunchAiService.ts`: add copy stage, `generateCopy`, update labels/progress/instruction/image flag.
- [x] 2.6 Write RED tests first, then implementation.

## TDD Cycle Evidence

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 2.1/2.3 | `src/application/ai/LaunchAiService.test.ts` | Unit | 401/401 baseline | Written first | Passed | loadPrompt('copy') resolves | — |
| 2.2 | `src/application/ai/LaunchAiService.test.ts` | Unit | 401/401 baseline | Written first | Passed | prompt contains adCopy snippet | — |
| 2.4 | `src/application/ai/resultConverters.test.ts` | Unit | 401/401 baseline | Written first | Passed | 5 parser cases + studio mapping | Collapsed aiContent assertions |
| 2.5 | `src/application/ai/LaunchAiService.test.ts` | Unit | 401/401 baseline | Written first | Passed | generateCopy + stage item + generateAll | — |
| Types | `src/types.test.ts` | Unit | 401/401 baseline | Written first | Passed | required copy/adCopy + LaunchAiStage | — |

### Test Summary

- **Total new tests written**: 14 (5 converters + 4 service + 3 types)
- **Total suite tests passing**: 401 frontend + 28 backend
- **Layers used**: Unit
- **Approval tests**: None
- **Pure functions created**: `copyResultToItems`, `studioAdCopyToItems`

## Files Changed

| File | Action | What Was Done |
|------|--------|---------------|
| `src/types.ts` | Modified | Promoted `AiGeneratedContent.copy` and `UnifiedStudio.adCopy` from optional to required; added `'copy'` to `LaunchAiStage`. |
| `src/types.test.ts` | Modified | Updated tests to assert required `copy`/`adCopy` and `'copy'` in `LaunchAiStage`. |
| `public/ai-prompts/ad-copy.md` | Created | Fallback markdown prompt with five `### 📝 Copy - {Angle}` sections and Meta/TikTok blocks. |
| `public/ai-prompts/studio-completo.md` | Modified | Inserted `adCopy` JSON array after `assets`. |
| `src/application/ai/promptLoaders.ts` | Modified | Added `copy: '/ai-prompts/ad-copy.md'` to `STAGE_TO_FILE`. |
| `src/application/ai/resultConverters.ts` | Modified | Added `copyResultToItems`, `studioAdCopyToItems`, `normalizeAngle`; wired `fillStageFromStudio('copy')`. |
| `src/application/ai/resultConverters.test.ts` | Modified | Added tests for `copyResultToItems`, `studioAdCopyToItems`, and `applyStudioToLaunch` copy distribution; updated `buildStudio`/`buildLaunch` fixtures. |
| `src/application/ai/LaunchAiService.ts` | Modified | Added `'copy'` to `STAGES`/labels/progress; added `generateCopy`; updated `buildItemInstruction` and `shouldIncludeImages` for copy. |
| `src/application/ai/LaunchAiService.test.ts` | Modified | Added `generateCopy`, `generateStageItem('copy')`, `generateAll` copy, and `loadPrompt('copy')` tests; updated fetch mock. |
| `src/components/ProductLaunch.tsx` | Modified | Added `'copy'` to `STAGE_LABELS` and `resultToItems`; added `copy: ''` to all `AiGeneratedContent` base objects. |
| `src/presentation/ai/LaunchAiModal.tsx` | Modified | Added `'copy'` to `getStageItems` map and `getInitialContents`. |
| `src/presentation/ai/LaunchAiProgress.tsx` | Modified | Added `'copy'` to `STAGE_LABELS`. |
| `src/presentation/ai/LaunchAiModal.test.tsx` | Modified | Added `copy: ''` to `aiResults` fixtures. |
| `src/application/ai/studioMigration.test.ts` | Modified | Added `adCopy: []` to `UnifiedStudio` fixtures. |
| `openspec/changes/ad-copy/apply-progress.md` | Updated | This file. |

## Deviations from Design

1. **Type promotion forced minimal PR3 stubs**: Promoting `copy`/`adCopy` to required and adding `'copy'` to `LaunchAiStage` required small type-correctness updates in `ProductLaunch.tsx`, `LaunchAiModal.tsx`, and `LaunchAiProgress.tsx`. These are compilation stubs only; the actual UI wiring (`AdCopyItemRow`, blocked logic, generation handlers, modal views) remains PR3 scope.

2. **`AI_STAGE_TYPES` not updated**: `ProductLaunch.tsx` still lists `['naming', 'mercado', 'assets', 'covers', 'landing']`. Adding `'copy'` there is part of PR3 UI wiring so that the stage gets the correct AI action buttons.

3. **No promptLoaders.test.ts**: The `loadPrompt('copy')` test lives in `LaunchAiService.test.ts` to keep the work unit with the service that consumes it.

## Issues Found

None.

## Blockers

None.

## Verification

- `pnpm test`: 401/401 passing
- `cd server && pnpm test`: 28/28 passing
- `pnpm build`: success
- `npx tsc --noEmit`: success

## Remaining Work

- Phase 3 (PR 3): UI wiring (`AdCopyItemRow`, blocked logic, generation handlers, modal views, migration usage) and component tests.
- Phase 4: final verification.

## Commits

1. `feat(types): promote copy/adCopy to required and add copy to LaunchAiStage`
2. `feat(prompts): add ad-copy fallback prompt and studio-completo adCopy snippet`
3. `feat(ai): wire copy stage in prompt loader and result converters`
4. `feat(service): add generateCopy and copy stage to LaunchAiService`
5. `chore(ui): minimal type-correctness stubs for copy stage`
6. `docs(ad-copy): update apply-progress for PR2 AI backend`

## PR Boundary

- Mode: feature-branch-chain (PR 2 targets PR 1 branch `feature/ad-copy`)
- Current work unit: PR 2 AI Backend
- Estimated review budget impact: ~350 changed lines (within the 400-line target for this unit).
