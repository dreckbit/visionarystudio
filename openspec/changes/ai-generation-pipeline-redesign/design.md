# Design: AI Generation Pipeline Redesign

## Technical Approach

Replace the single `generateStudio` call with four explicit, sequential service methods. Each method loads its own prompt, calls `GeminiTextProvider` with `gemini-3.1-pro-preview` / temperature 0.7, validates the returned structure, and writes the result back to the launch. `ProductLaunch.tsx` orchestrates the wizard, pauses at naming for user selection, then resumes through assets/landing and covers. Stage locking reuses `isStageBlocked` after reordering `LAUNCH_STAGES` so the dependency chain matches the pipeline.

## Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Model & temperature | `gemini-3.1-pro-preview` at `0.7` for all creative text calls, passed explicitly by each service method | Spec requirement; keeps provider pass-through so future model changes are single-line, and the requirement is verifiable in code. |
| Service shape | Five methods (`generateMarketStudy`, `generateNaming`, `generateAssets`, `generateLanding`, `generateCovers`) instead of `generateStudio` | Each stage has distinct inputs, outputs and validators; matches the spec's data contract. |
| Stage order | Keep `assets` (order 2), `covers` (order 3), `landing` (order 4) as defined in `LAUNCH_STAGES` | Avoids breaking existing progress calculation, tests, and UI ordering. Covers depends on both market study and naming; landing depends on the same. |
| Naming pause | `ProductLaunch.tsx` stops after naming until `handleUpdateLaunch` marks naming completed | Reuses existing `NamingEditor` accept flow; no new UI components. |
| Validation location | Inside each `LaunchAiService` stage method, throwing `AiValidationError` | Fails fast, preserves prior successful stages, and lets the component show a toast. |
| Reference images | Cap and filter in `ImageGenerationService.generate` before forwarding | Centralizes the 4-image limit and image-type guard for all callers. |

## Sequence Diagram

```
User ──► ProductLaunch ──► LaunchAiService.generateMarketStudy()
                                │
                                ▼
                        loadPrompt('mercado')
                                │
                                ▼
                        GeminiTextProvider ──► /api/ai/gemini-text/generate
                                │
                                ▼
                        validate marketInsight / marketAngle
                                │
                                ▼
ProductLaunch ◄── result ◄── saveLaunch(marketInsight)
   │
   ▼
User clicks "Generar Naming"
   │
   ▼
LaunchAiService.generateNaming() ──► 5 options
   │
   ▼
NamingEditor renders options ──► User selects / edits / accepts
   │
   ▼
saveLaunch(chosenName, chosenPromise, naming completed)
   │
   ▼
User runs assets
   │
   ▼
LaunchAiService.generateAssets() ──► uses chosenName + chosenPromise + marketInsight
   │
   ▼
mergeAiItems() maps to existing `assets` items by normalized title
   │
   ▼
User runs landing
   │
   ▼
LaunchAiService.generateLanding() ──► uses chosenName + chosenPromise + marketInsight
   │
   ▼
mergeAiItems() maps to existing `landing` items by normalized title
   │
   ▼
User runs covers
   │
   ▼
LaunchAiService.generateCovers() ──► bilingual prompts + marketAngle
   │
   ▼
ImageGenerationModal ──► ImageGenerationService ──► GeminiImageProvider
   │                                                          │
   ▼                                                          ▼
select reference images                            /api/ai/gemini-image/generate
   │                                                          │
   └───────────────────── up to 4 images ─────────────────────┘
```

## Data Flow

| Source | Field | Consumers |
|---|---|---|
| Market study output | `marketInsight`, `marketAngle` | Naming, assets/landing, covers prompts |
| Naming selection | `chosenName`, `chosenPromise` | Assets/landing, covers prompts |
| Analysis | `referenceImages` | ImageGenerationModal → ImageGenerationService → GeminiImageProvider (capped at 4) |
| Covers output | `imagePrompt.es`, `imagePrompt.en` | `imagePrompt.en` sent to image generation |

## File Changes

| File | Action | Description |
|---|---|---|
| `src/infrastructure/ai/providers/GeminiTextProvider.ts` | Modify | Pass `model` and `temperature` through; default to `gemini-3.1-pro-preview` / `0.7` only when caller omits them. |
| `src/application/ai/LaunchAiService.ts` | Modify | Replace unified studio entry with five stage methods (`generateMarketStudy`, `generateNaming`, `generateAssets`, `generateLanding`, `generateCovers`); keep `regeneratePiece` for single-item edits and update it to `gemini-3.1-pro-preview` / `0.7`. |
| `src/application/ai/LaunchAiService.test.ts` | Modify | Add tests for the four stage methods and validators. |
| `src/application/ai/promptLoaders.ts` | Modify | No new files; existing stage map reused. |
| `src/application/ai/resultConverters.ts` | Modify | Add per-stage parsers for naming options, assets mapping, landing mapping, and bilingual covers. |
| `src/application/ai/resultConverters.test.ts` | Modify | Cover new parsers and validation hooks. |
| `src/application/ai/studioSchema.ts` | Modify | Add `validateNamingOutput`, `validateAssetsLandingOutput`, `validateCoversOutput` helpers. |
| `src/types.ts` | Modify | Extend `StudioCoverSpec` to require `imagePromptEn`; keep `LAUNCH_STAGES` order unchanged. |
| `src/components/ProductLaunch.tsx` | Modify | Orchestrate four-stage flow, pause at naming, route toasts. |
| `public/ai-prompts/covers-generic.md` | Modify | Add visual-analysis section, few-shot examples, bilingual `imagePrompt.es` + `imagePrompt.en`. |
| `public/ai-prompts/naming-promise.md` | Modify | Enforce exactly 5 options and promise ≤ 7 words. |
| `src/application/ai-image/ImageGenerationService.ts` | Modify | Cap `sourceImages` to 4 and reject non-image data URLs before provider call. |
| `src/application/ai-image/ImageGenerationService.test.ts` | Create | Test image cap and filtering. |

## Interfaces / Contracts

```ts
// LaunchAiService public surface
async generateMarketStudy(launch, analysis, onProgress): Promise<MarketInsight>
async generateNaming(launch, analysis, onProgress): Promise<NamingOption[]>
async generateAssets(launch, analysis, onProgress): Promise<LaunchStageItem[]>
async generateLanding(launch, analysis, onProgress): Promise<LaunchStageItem[]>
async generateCovers(launch, analysis, onProgress): Promise<StudioCoverSpec[]>

// Naming option shape (kept minimal, inline with types.ts)
type NamingOption = { name: string; promise: string; rationale: string };

// Covers now require bilingual prompts
type StudioCoverSpec = {
  angle: CoverAngle;
  trigger: string;
  composition: CompositionStyle;
  headline: string;            // ≤ 5 words
  imagePrompt: string;         // es prompt, for record/display
  imagePromptEn: string;       // en prompt, sent to image model
};
```

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Unit | `LaunchAiService` stage methods | Vitest mocks for provider; assert correct model, temperature, prompt variables, and validator calls. |
| Unit | Per-stage validators | Assert word-count limits, required fields, and exact option counts. |
| Unit | `resultConverters` parsers | Assert naming options, assets/landing merge, bilingual cover extraction. |
| Unit | `ImageGenerationService` reference-image cap | Assert > 4 images truncated and non-images rejected. |
| Unit | `ProductLaunch.tsx` orchestration | Assert stage blocking, naming pause, and toast dispatch via component tests. |

## Migration / Rollout

No data migration: the change reuses `ProductLaunch`, `MarketInsight`, `chosenName`, `chosenPromise`, and `marketInsight` fields. Existing `studio` and `aiResults` fields remain in storage but are no longer written by the new flow. Rollback is the reverse of the PR chain.

## Naming Editor Validation

The existing `NamingEditor` component MUST validate the edited/selected promise before calling `onUpdateLaunch`. If the trimmed promise exceeds 7 words, the accept button MUST be disabled and a helper text MUST warn the user. This enforces the word-count rule for both AI-generated and user-edited promises.

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Higher latency from four sequential AI calls | High | Each stage is independently triggerable; users can run only the stages they need. |
| `gemini-3.1-pro-preview` availability or cost changes | Medium | Provider abstraction remains; fallback model can be configured in `AiConfig` without touching consumers. |
| Reference-image payload size limits | Medium | `ImageGenerationService` caps and filters images before sending; future slice can add resizing. |

## Chained PR Plan

This change exceeds the 400-line review budget. Use stacked PRs to `main` in this order:

1. **Model upgrade + market study** — `GeminiTextProvider`, `generateMarketStudy`, prompt, tests. (~250 changed lines)
2. **Naming editor wiring** — `generateNaming`, `NamingEditor` pause + 7-word validation, tests. (~300 changed lines)
3. **Assets + landing rewrite** — `generateAssets`, `generateLanding`, `resultConverters` mapping, tests. (~350 changed lines)
4. **Covers + reference-image forwarding** — bilingual cover prompts, `ImageGenerationService` cap, tests. (~300 changed lines)
5. **UI orchestration wiring** — `ProductLaunch.tsx` stage locking, wizard flow, toast routing, component tests. (~350 changed lines)

Each PR includes its own tests and docs; no PR mixes stages. Estimates are rough and depend on prompt-line counts.

## Open Questions

- [x] `regeneratePiece` will be kept for single-item edits and updated to use `gemini-3.1-pro-preview` / `0.7`.
- [ ] Do we want per-stage retry buttons in `LaunchAiModal` for the new four-stage flow? (Decision deferred to implementation.)
