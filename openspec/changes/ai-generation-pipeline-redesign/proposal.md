# Proposal: AI Generation Pipeline Redesign

## Summary

Replace the single-shot `gemini-2.5-flash` AI call in the product-launch workflow with a four-stage sequential pipeline driven by `gemini-3.1-pro-preview` at temperature 0.7. The new stages are market study, naming (five options with manual user selection), assets + landing page, and dedicated cover generation. Reference images will flow through to the image generation model, capped at four, and cover prompts will be strengthened with bilingual output and visual reference analysis.

## Motivation

The current unified JSON generation produces poor-quality results: covers ignore the market study, copy is weak, the AI auto-selects the product name, promises exceed seven words, and reference images never reach the image model. These issues reduce launch quality and remove user control over branding.

## Goals

- Split generation into four sequential calls that produce `marketInsight`, naming options, assets/landing content, and covers.
- Upgrade all creative text generation to `gemini-3.1-pro-preview` with temperature fixed at 0.7.
- Generate five naming options and let the user choose `chosenName` and `chosenPromise` through the existing `NamingEditor` UI.
- Enforce a maximum of seven words for promises and five words for cover headlines.
- Forward up to four reference images through `ImageGenerationModal` → `ImageGenerationService` → `GeminiImageProvider` → `/api/ai/gemini-image/generate` → Gemini `interactions` API.
- Improve cover prompts by analyzing reference images visually, adding few-shot examples from `SISTEMA_MAESTRO_MARKETING_ECOM.md`, and generating `imagePrompt` in Spanish and English (English used for Gemini Image).
- Ensure each cover reflects its angle and the consolidated `marketAngle`.
- Validate structural output without auto-retrying image generation; regeneration remains user-triggered.

## Non-Goals

- Redesigning existing UI components beyond wiring `NamingEditor`, `StageSection`, `ImageGenerationModal`, and `LaunchAiModal`.
- Adding automatic image quality scoring or auto-regeneration loops.
- Supporting more than four reference images.
- Changing persistence or launch state shape beyond the new AI fields.

## Proposed Approach

### Capabilities

- **New**: `ai-market-study`, `ai-naming`, `ai-covers`, `reference-image-forwarding`.
- **Modified**: `ai-assets-landing` (now consumes `chosenName`, `chosenPromise`, and `marketInsight`).

### Pipeline

1. **Market study** call returns `marketInsight`.
2. **Naming** call returns five options; the user selects `chosenName` and `chosenPromise` via `NamingEditor`.
3. **Assets + landing** call uses the chosen name/promise and market insight.
4. **Covers** call receives full consolidated context and outputs angle-aware covers.

### Technical Changes

- Update `GeminiTextProvider.ts` to use `gemini-3.1-pro-preview` and temperature 0.7.
- Refactor `LaunchAiService.ts` from one unified call into four sequential calls with per-stage schemas.
- Update `promptLoaders.ts` and `resultConverters.ts` for new outputs.
- Update `studioSchema.ts` and `types.ts` for `marketInsight`, naming options, chosen fields, and bilingual cover prompts.
- Update cover prompt files with visual-analysis instructions and few-shot examples.
- Pass reference images through the image generation stack with a four-image cap.

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Higher latency from four sequential calls | High | Cache intermediate results and support per-stage regeneration. |
| `gemini-3.1-pro-preview` availability or cost changes | Medium | Keep provider abstraction; evaluate fallback in design phase. |
| Reference-image payload size limits | Medium | Resize and cap images at four before sending to the API. |

## Rollback Plan

1. Revert `GeminiTextProvider.ts`, `LaunchAiService.ts`, and prompt files to the previous single-call implementation.
2. Remove new fields from `studioSchema.ts` and `types.ts`.
3. Restore the prior single-call pipeline from the commit before merge if deployed.

## Success Criteria

- [ ] `marketInsight` is generated before naming.
- [ ] Naming presents five options and stores user-selected `chosenName` and `chosenPromise`.
- [ ] Promises are seven words or fewer; cover headlines are five words or fewer.
- [ ] Covers reflect the `marketAngle` and their angle-specific strategy.
- [ ] Reference images reach the Gemini Image `interactions` API, limited to four.
- [ ] Structural output is validated without auto-retrying image generation.
- [ ] `pnpm test` and `pnpm build` pass.
