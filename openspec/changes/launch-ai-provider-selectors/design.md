# Design: Launch AI Provider Selectors

## Technical Approach

Add two `CustomSelect` selectors to the launch top-card filter row so users can pick the text/planning AI and the image AI independently. Persist both choices inside the existing `AiConfig` shape, migrate legacy configs that only have `selectedProvider`, and wire a new `ImageProviderFactory` (mirroring `ProviderFactory`) through the DI container. Image generation keeps forwarding reference images as base64 `data:image/*` URLs; only the selected `AiImageProvider` instance changes. The `ImageGenerationModal` no longer displays a provider selector or label.

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Provider IDs | Keep text IDs in `AiProviderId`; add `AiImageProviderId` in `domain/ai-image`. | Put both in `domain/ai`. | Image and text are separate ports; separate types prevent leaking text defaults into image factory. |
| Config shape | Extend `AiConfig` with `selectedTextProvider` and `selectedImageProvider`; keep legacy `selectedProvider` optional. | Two separate config files. | Reuses existing repository/LocalStorage plumbing and makes migration additive. |
| Image factory | New `ImageProviderFactory` in `infrastructure/ai-image/providers`. | Put logic inside `ProviderFactory`. | Mirrors existing text factory and keeps image concerns isolated. |
| Unconfigured UX | Extend `CustomSelect` to support disabled options; disabled providers cannot be selected. | Hide unconfigured providers or show toast on selection. | Stakeholder decision: keep providers visible but disabled so users know they exist and cannot enter an invalid state. |
| Service lifecycle | Recreate `AiGenerationService` and `ImageGenerationService` when selected providers change. | Pass factory into services. | Simpler, matches current class-based services, and avoids refactoring service internals. |
| Modal cleanup | Remove provider label from `ImageGenerationModal`. | Keep provider label or add selector. | Stakeholder decision: provider is chosen globally in the launch top card; the modal only needs generation controls. |

## Data Flow

1. `ProductLaunch` loads `AiConfig` from `aiContainer.configRepository`.
2. The panel derives selector options from factory registries and marks unconfigured providers disabled.
3. On change, the panel saves the new selection back to the repository and recreates the corresponding service via the container.
4. AI generation uses the service built from the selected provider.
5. Reference images flow unchanged through `ImageGenerationService.generate` to `AiImageProvider.generateImage`.
6. `ImageGenerationModal` receives the already-configured `imageService` and does not render a provider selector.

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/domain/ai/models/AiConfig.ts` | Modify | Add `selectedTextProvider`, `selectedImageProvider`, widen `providers` record key union. |
| `src/domain/ai-image/models/AiImageProviderId.ts` | Create | Image provider ID type: `'gemini-image' | 'chatgpt-image'`. |
| `src/infrastructure/ai-image/providers/ImageProviderFactory.ts` | Create | Builds `AiImageProvider` from `selectedImageProvider`. |
| `src/infrastructure/ai-image/providers/GeminiImageProvider.ts` | Modify | Change `id` to `'gemini-image'` so factory mapping is consistent. |
| `src/infrastructure/ai/providers/ProviderFactory.ts` | Modify | Accept optional `id` and resolve from `selectedTextProvider` / legacy `selectedProvider`. |
| `src/infrastructure/container.ts` | Modify | Add `createImageProvider()` and `createImageGenerationService()`. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.ts` | Modify | Migrate legacy shape; default missing fields. |
| `src/components/CustomSelect.tsx` | Modify | Add `disabled` option support. |
| `src/components/ProductLaunch.tsx` | Modify | Render selectors, load/save config, recreate services on selection change. |
| `src/presentation/ai-image/components/ImageGenerationModal.tsx` | Modify | Remove provider selector/label; keep reference images, effort, aspect ratio, and prompt. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.test.ts` | Create | Migration + round-trip tests. |
| `src/infrastructure/ai/providers/ProviderFactory.test.ts` | Create | Text provider creation tests. |
| `src/infrastructure/ai-image/providers/ImageProviderFactory.test.ts` | Create | Image provider creation tests. |

## Interfaces / Contracts

```ts
// src/domain/ai/models/AiConfig.ts
export type AiProviderId = 'gemini-text' | 'kimi-2.7-code' | 'minimax';

export type AiImageProviderId = 'gemini-image' | 'chatgpt-image';

export interface AiConfig {
  selectedProvider?: AiProviderId;          // legacy fallback
  selectedTextProvider: AiProviderId;
  selectedImageProvider: AiImageProviderId;
  providers: Partial<Record<AiProviderId | AiImageProviderId, AiProviderConfig>>;
}

// src/infrastructure/ai-image/providers/ImageProviderFactory.ts
export class ImageProviderFactory {
  static create(config: AiConfig, id?: AiImageProviderId): AiImageProvider {
    const providerId = id ?? config.selectedImageProvider;
    const cfg = config.providers[providerId];
    switch (providerId) {
      case 'gemini-image':
        return new GeminiImageProvider(cfg?.baseUrl);
      case 'chatgpt-image':
        throw new Error(`ChatGPT Image is not implemented in this slice: ${providerId}`);
      default:
        throw new Error(`Image provider not supported: ${providerId}`);
    }
  }
}
```

`ProviderFactory.create` follows the same pattern for text providers, defaulting to `config.selectedTextProvider ?? config.selectedProvider`.

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | `LocalStorageConfigRepository` | Default config, legacy `selectedProvider` migration, save/load round-trip using `vi.stubGlobal('localStorage', …)`. |
| Unit | `ProviderFactory` | Returns correct class for `gemini-text`; throws for unsupported ID. |
| Unit | `ImageProviderFactory` | Returns `GeminiImageProvider` for `gemini-image`; throws for unsupported ID and for `chatgpt-image` in this slice. |
| Type | `tsc --noEmit` | Ensure `AiConfig` changes compile across consumers. |

## Migration / Rollout

`LocalStorageConfigRepository.load()` will normalize the stored object:

```ts
return {
  selectedProvider: parsed.selectedProvider,
  selectedTextProvider: parsed.selectedTextProvider ?? parsed.selectedProvider ?? 'gemini-text',
  selectedImageProvider: parsed.selectedImageProvider ?? 'gemini-image',
  providers: parsed.providers ?? {}
};
```

Legacy users keep their text provider, image provider defaults to Gemini (matching the previous hard-coded behavior), and the next save writes the new keys. Rollback is a single revert; older keys remain readable.

## Sequence Diagram — Image Generation with Provider Selection

```mermaid
sequenceDiagram
  actor U as User
  participant PL as ProductLaunch
  participant CR as LocalStorageConfigRepository
  participant C as AppContainer
  participant IPF as ImageProviderFactory
  participant IG as ImageGenerationService
  participant GP as GeminiImageProvider
  participant API as /api/ai/gemini-image/generate

  PL->>CR: load()
  CR-->>PL: AiConfig (selectedImageProvider)
  PL->>C: createImageProvider(config)
  C->>IPF: create(config, 'gemini-image')
  IPF-->>C: GeminiImageProvider
  C-->>PL: ImageGenerationService(provider)

  U->>PL: select image provider
  PL->>CR: save(updated AiConfig)
  PL->>C: createImageProvider(config)
  C-->>PL: ImageGenerationService(newProvider)

  U->>PL: click Generar Imagen
  PL->>IG: generate(prompt, sourceImages)
  IG->>GP: generateImage({..., sourceImages})
  GP->>API: POST with sourceImages
  API-->>GP: { imageData, mimeType }
  GP-->>IG: AiImageResponse
  IG-->>PL: data URL
```

## Open Questions

None — all resolved by stakeholders.
