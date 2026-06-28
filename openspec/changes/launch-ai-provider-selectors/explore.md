# Exploration: launch-ai-provider-selectors

## Current State

The **Lanzamientos** tab is rendered by `LaunchManager.tsx` and delegates to `ProductLaunchPanel` (`src/components/ProductLaunch.tsx`). The top card already contains the search/config controls (lines ~2053-2106): a product-name search input, a status `CustomSelect`, an ad-account `CustomSelect`, and a settings gear that toggles an inline ad-account management panel.

The bottom card is the product card. Each card has a **"Generar con IA"** button that triggers `handleGenerateAllAi` and a **"Resultados IA"** button that opens `LaunchAiModal`. Image generation is available for the `covers` and `landing` stages via `ImageGenerationModal`.

### AI Provider Architecture

- **Text/planning provider** is modelled in the Clean Architecture layer:
  - Port: `src/domain/ai/ports/AiProvider.ts`
  - Config: `src/domain/ai/models/AiConfig.ts` with a single `selectedProvider` and a `providers` map keyed by `AiProviderId` (`'gemini-text' | 'nano-banana-pro' | 'openai'`).
  - Repository: `src/infrastructure/ai/repositories/LocalStorageConfigRepository.ts` persists to `localStorage` under `visionarystudio:ai-config:v1`.
  - Factory: `src/infrastructure/ai/providers/ProviderFactory.ts` returns one of `GeminiTextProvider`, `NanoBananaProvider`, or `OpenAiProvider`.
  - Container: `src/infrastructure/container.ts` exposes `createProvider()` and `createGenerationService()`.
  - Service: `src/application/ai/LaunchAiService.ts` uses the injected `AiProvider`. It already sends `analysis.referenceImages` as base64 image inputs to the text provider.

- **Image provider** is modelled separately:
  - Port: `src/domain/ai-image/ports/AiImageProvider.ts`
  - Service: `src/application/ai-image/ImageGenerationService.ts` accepts any `AiImageProvider`.
  - Only `GeminiImageProvider` exists (`src/infrastructure/ai-image/providers/GeminiImageProvider.ts`).
  - In `ProductLaunch.tsx` the image service is currently hard-coded:
    ```ts
    setImageGenService(new ImageGenerationService(new GeminiImageProvider()));
    ```

### Image / Reference Data Flow

- Reference images live on `Analysis.referenceImages` as base64 `data:image/...` strings (max 4, uploaded in `DevelopmentSection.tsx`).
- `LaunchAiService.generateStage` converts them with `ImageFormatAdapter.fromDataUrl` and passes them in `AiRequest.images`.
- `ImageGenerationModal` already sends selected reference images as `sourceImages` to `ImageGenerationService.generate`, which forwards them to `AiImageProvider.generateImage`.
- Generated images are stored back on `LaunchStageItem.imageUrl` as data URLs and persisted through `saveLaunch`.

### Proxy Routes (server/src/index.ts)

- `/api/ai/:providerId` — generic chat-completions proxy for `nano-banana-pro` and `openai`.
- `/api/ai/gemini-text/generate` — Gemini text proxy.
- `/api/ai/gemini-image/generate` — Gemini image proxy.
- No routes exist for `kimi`, `minimax`, or `chatgpt-image`.

### Existing Dropdown Pattern

`src/components/CustomSelect.tsx` is the only dropdown in use. It accepts `value`, `onChange(value: string)`, `options: {value,label}[]`, `placeholder`, and `className`. It renders a Tailwind-styled trigger and a `z-[100]` absolute panel.

## Affected Areas

| File | Why it's affected |
|------|-------------------|
| `src/components/ProductLaunch.tsx` | Top card UI for the new selectors; wiring of selected providers into `LaunchAiService` and `ImageGenerationService`. |
| `src/components/CustomSelect.tsx` | Reused as-is; no changes expected unless new variants are needed. |
| `src/domain/ai/models/AiConfig.ts` | Must expand to support separate text and image provider selection. |
| `src/infrastructure/ai/providers/ProviderFactory.ts` | Must handle new text provider IDs (`kimi-2-7-code`, `minimax`, second `gemini-text` variant). |
| `src/infrastructure/ai-image/providers/` | Must add `NanoBananaImageProvider` and `ChatGptImageProvider` (or equivalent). |
| `src/infrastructure/ai-image/index.ts` | Must export new image providers. |
| `src/infrastructure/container.ts` | Must expose a way to create the selected text and image providers from config. |
| `src/application/ai-image/ImageGenerationService.ts` | Likely unchanged, but provider-injection contract must stay clean. |
| `server/src/index.ts` | Must add proxy routes for any provider that does not already have one. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.ts` | Must migrate/read new config shape safely. |
| `src/db.ts` | Not directly affected unless per-launch provider preferences are stored in IndexedDB instead of LocalStorage. |

## Approaches

### 1. UI-Only Selectors + Stubs

Add the two `CustomSelect` controls to the top card, persist the selected values in component state (or extend `AiConfig`), and keep the actual provider wiring unchanged. New providers render a "No configurado" toast when selected.

- **Pros**: Very small change; keeps review under budget; no external API details needed.
- **Cons**: Does not deliver real value; the duplicate "Gemini" option is confusing without a real backend.
- **Effort**: Low.

### 2. Global Config + Existing Providers First

Extend `AiConfig` to have `selectedTextProvider` and `selectedImageProvider`. Update `LocalStorageConfigRepository` with a safe migration. Update `ProviderFactory` to return the selected text provider. Add an `ImageProviderFactory` and wire it in `ProductLaunch.tsx` so `imageGenService` is created from config. Ship this with the currently working providers (`gemini-text`, `gemini-image`, `nano-banana-pro`). Leave `kimi-2-7-code`, `minimax`, and `chatgpt-image` as disabled/placeholder options until their routes are added.

- **Pros**: Uses existing patterns; separates UI/config plumbing from provider implementation; can be verified end-to-end with Gemini + NanoBanana Pro.
- **Cons**: Requires deciding how to represent the duplicate "Gemini" option and how to disable unconfigured providers.
- **Effort**: Medium.

### 3. Full Provider Integration in One Change

Implement selectors, config, factories, server routes, and adapters for all requested providers in a single change.

- **Pros**: Fully satisfies the request.
- **Cons**: Requires API keys/endpoints/models for Kimi 2.7 Code, MiniMax, and ChatGPT Image; high risk of exceeding the 400-line review budget; hard to test without live credentials.
- **Effort**: High.

## Recommendation

Use **Approach 2** as the first slice:

1. Add the two selectors to the top card using `CustomSelect`.
2. Extend `AiConfig` to support independent text and image provider selection.
3. Add `ImageProviderFactory` and update `ProductLaunch.tsx` to create `imageGenService` from config instead of hard-coding `GeminiImageProvider`.
4. Keep unconfigured providers (`kimi-2-7-code`, `minimax`, `chatgpt-image`) visible but show a clear "Provider not configured" state when selected.
5. Add the missing `NanoBananaImageProvider` only if the NanoBanana endpoint truly supports image generation; otherwise treat it as not-yet-configured in the first slice.

This gives the user immediate selector UX and working provider switching for the providers that already exist, while the proposal phase can plan the per-provider implementation slices.

## Risks

- **Duplicate "Gemini" option**: The user explicitly listed Gemini twice for the text selector. We need a UI/value strategy (e.g. same label, different `value` IDs) and must confirm whether both entries map to the same provider or different models.
- **Missing provider details**: No endpoints, model names, request/response formats, or API keys are known for Kimi 2.7 Code, MiniMax, or ChatGPT Image. These must be supplied before implementation.
- **Image provider confusion**: NanoBanana Pro currently has a text/chat-completions adapter only. It is unclear whether the existing API key and route can be reused for image generation or if a separate image endpoint is required.
- **Reference-image payload size**: Sending up to 4 base64 reference images per request can already be large; new providers must accept multi-image base64 payloads in the proxy or client.
- **Review budget**: Adding even two selectors plus config plumbing can easily exceed 400 changed lines once tests and server routes are included. Plan for chained PRs if more than one provider is implemented.
- **Config migration**: Changing `AiConfig` shape requires `LocalStorageConfigRepository` to read legacy objects gracefully.
- **State ownership**: `ProductLaunchPanel` is used both controlled and uncontrolled; the new selectors should probably read/write global config (LocalStorage) rather than per-launch state so the choice survives refresh.

## Ready for Proposal

Yes, with the following clarifications needed from the user/stakeholder:

1. Are the two "Gemini" entries in the text selector intentionally duplicate labels for the same provider, or two different Gemini models?
2. What are the exact API endpoints, model names, and authentication mechanisms for Kimi 2.7 Code, MiniMax, and ChatGPT Image?
3. Does NanoBanana Pro support image generation through the existing `/api/ai/nano-banana-pro` route, or does it need a separate image endpoint?
4. Should provider selection be persisted globally (LocalStorage), per-launch, or per-user session?
5. Should unconfigured providers be hidden, disabled, or visible-but-toast on selection?
