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
- Enable currently working providers (`gemini-text`, `gemini-image`, `nano-banana-pro`) and surface unconfigured providers as disabled or toast-triggered.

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
- `launches`: Top card now displays provider selectors and passes selected providers to generation services; existing stage/mapping behavior unchanged.

## Approach

Follow Approach 2 from exploration: UI selectors + global config + factory wiring. Add selectors using `CustomSelect` in the existing top-card control row. Extend `AiConfig` with separate text/image keys and migrate legacy config. Create an `ImageProviderFactory` mirroring `ProviderFactory`, update `container.ts`, and instantiate services from config in `ProductLaunch.tsx`. Unconfigured providers remain visible but disabled or trigger a "Provider not configured" toast on selection.

## Assumptions
- The duplicate "Gemini" entry in the text list represents a variant (e.g., "Gemini Flash"); both map to the existing Gemini text adapter until the stakeholder clarifies the difference.
- Provider selection is global and persisted in LocalStorage, matching the existing `AiConfig` pattern.
- NanoBanana Pro image generation can reuse the existing text/chat-completions proxy route if an image endpoint is not available; if it cannot, it is treated as not-yet-configured.

## Open Product Decisions
1. Is the second "Gemini" entry a duplicate label or a distinct model?
2. Should unconfigured providers be hidden, disabled, or visible-but-toast on selection?
3. What are the API endpoints, model names, and auth for Kimi 2.7 Code, MiniMax, and ChatGPT Image?
4. Does NanoBanana Pro support image generation through the existing route or need a separate endpoint?

## Suggested Slices
1. **First slice** (this change): selectors, config migration, factory wiring, and working providers only.
2. **Follow-up**: implement NanoBanana Pro image generation if endpoint exists.
3. **Follow-up**: add Kimi 2.7 Code, MiniMax, and ChatGPT Image backends once API details are provided.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/components/ProductLaunch.tsx` | Modified | Adds selectors; wires selected providers into services. |
| `src/domain/ai/models/AiConfig.ts` | Modified | Adds `selectedTextProvider` and `selectedImageProvider`. |
| `src/infrastructure/ai-image/providers/` | New | Adds `ImageProviderFactory` and stubs for future providers. |
| `src/infrastructure/container.ts` | Modified | Exposes image provider creation from config. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.ts` | Modified | Migrates legacy config shape safely. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Duplicate "Gemini" entry confuses users | Med | Treat second as "Gemini Flash" variant; confirm with stakeholder. |
| Unconfigured providers selected by users | Med | Disable or show toast; default to working provider. |
| Legacy config migration breaks | Low | Fallback to defaults when keys missing. |
| Reference-image payload too large | Med | Reuse existing base64 forwarding; validate provider limits in follow-ups. |

## Rollback Plan

Revert the commit/PR. Legacy LocalStorage config remains readable because migration is additive; remove new keys if desired. If selectors were already interacted with, default values restore previous hard-coded behavior.

## Dependencies

- Stakeholder confirmation on duplicate Gemini intent and unconfigured-provider UX.
- API details for Kimi, MiniMax, and ChatGPT Image in follow-up slices.

## Success Criteria

- [ ] Two selectors appear in the launch top card using `CustomSelect`.
- [ ] Selected providers persist across reloads via LocalStorage.
- [ ] Text generation uses selected text provider; image generation uses selected image provider.
- [ ] Reference images are sent to the selected image provider, not just described.
- [ ] Existing launch AI stage behavior remains unchanged.
- [ ] `pnpm test` and `pnpm build` pass.
