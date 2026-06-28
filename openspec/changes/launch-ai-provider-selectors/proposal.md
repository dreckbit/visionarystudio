# Proposal: Launch AI Provider Selectors

## Intent

Add two provider selectors to the top card of the launch section so users can choose which AI generates product text/planning and which generates product images. Today the text provider is globally configured but not selectable from the launch UI, and the image provider is hard-coded to Gemini. This change gives users direct control without leaving the launch workflow.

## Scope

### In Scope
- Two `CustomSelect` selectors in `ProductLaunch.tsx` top card: Text/Planning AI and Image AI.
- Extend `AiConfig` to persist separate `selectedTextProvider` and `selectedImageProvider`.
- Safe migration in `LocalStorageConfigRepository` for legacy single-provider config.
- `ImageProviderFactory` and wiring so `ImageGenerationService` uses the selected image provider.
- Reference images forwarded as base64 inputs to the selected image provider (existing behavior preserved).
- Text providers in the first slice: `gemini-text` (enabled), `kimi-2.7-code` (disabled), `minimax` (disabled).
- Image providers in the first slice: `gemini-image` (enabled), `chatgpt-image` (disabled until API key is configured in `.env`).
- Remove the provider label from `ImageGenerationModal.tsx`; keep only reference images, effort, aspect ratio, and custom prompt.

### Out of Scope / Non-Goals
- New AI stages, redesign of other launch UI, or changes to launch AI mapping logic.
- Implementing Kimi 2.7 Code, MiniMax, or ChatGPT Image backends.
- Per-launch or per-user persistence; selection remains global LocalStorage.
- Configuring API keys or proxy routes beyond existing working providers.

## Capabilities

### New Capabilities
- `ai-text-provider-selection`: Text/planning provider selector in launch top card with persistence.
- `ai-image-provider-selection`: Image provider selector in launch top card with persistence and reference-image pass-through.

### Modified Capabilities
- `launches`: Top card now displays provider selectors and passes selected providers to generation services; `ImageGenerationModal` no longer shows a provider label; existing stage/mapping behavior unchanged.

## Approach

Follow Approach 2 from exploration: UI selectors + global config + factory wiring. Add selectors using `CustomSelect` in the existing top-card control row. Extend `AiConfig` with separate text/image keys and migrate legacy config. Create an `ImageProviderFactory` mirroring `ProviderFactory`, update `container.ts`, and instantiate services from config in `ProductLaunch.tsx`. Unconfigured providers are visible but disabled in the dropdown and cannot be selected.

## Assumptions
- Text provider labels are **Gemini**, **Kimi 2.7 Code**, and **MiniMax**; the previous duplicate "Gemini" entry was a typo.
- Image generation in the first slice uses **Gemini 3.1 Flash Image**; Nano Banana Pro is not used for images.
- ChatGPT Image appears in the image selector but remains disabled until its API key is configured in `.env`.
- Provider selection is global and persisted in LocalStorage, matching the existing `AiConfig` pattern.

## Open Product Decisions

None — all decisions resolved by stakeholders.

## Suggested Slices
1. **First slice** (this change): selectors, config migration, factory wiring, Gemini text/image as working providers, ChatGPT Image mounted but disabled, remove modal provider label.
2. **Follow-up**: implement ChatGPT Image backend once API key and route details are provided.
3. **Follow-up**: add Kimi 2.7 Code and MiniMax backends once API details are provided.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/components/ProductLaunch.tsx` | Modified | Adds selectors; wires selected providers into services. |
| `src/domain/ai/models/AiConfig.ts` | Modified | Adds `selectedTextProvider` and `selectedImageProvider`. |
| `src/domain/ai-image/models/AiImageProviderId.ts` | Create | Image provider ID type. |
| `src/infrastructure/ai-image/providers/ImageProviderFactory.ts` | Create | Builds `AiImageProvider` from `selectedImageProvider`. |
| `src/infrastructure/container.ts` | Modified | Exposes image provider creation from config. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.ts` | Modified | Migrates legacy config shape safely. |
| `src/components/CustomSelect.tsx` | Modified | Adds `disabled` option support. |
| `src/presentation/ai-image/components/ImageGenerationModal.tsx` | Modified | Removes provider label; keeps reference images, effort, aspect ratio, and prompt. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Disabled-provider UX confuses users | Low | Show disabled options with a lock/gray style; selected provider always remains valid. |
| Legacy config migration breaks | Low | Fallback to defaults when keys missing. |
| Reference-image payload too large | Med | Reuse existing base64 forwarding; validate provider limits in follow-ups. |

## Rollback Plan

Revert the commit/PR. Legacy LocalStorage config remains readable because migration is additive; remove new keys if desired. If selectors were already interacted with, default values restore previous hard-coded behavior.

## Dependencies

None blocking.

## Success Criteria

- [ ] Two selectors appear in the launch top card using `CustomSelect`.
- [ ] Selected providers persist across reloads via LocalStorage.
- [ ] Text generation uses selected text provider; image generation uses selected image provider.
- [ ] Reference images are sent to the selected image provider, not just described.
- [ ] Unconfigured providers are disabled in the dropdown and cannot be selected.
- [ ] `ImageGenerationModal` no longer shows a provider selector or label.
- [ ] Existing launch AI stage behavior remains unchanged.
- [ ] `pnpm test` and `pnpm build` pass.
