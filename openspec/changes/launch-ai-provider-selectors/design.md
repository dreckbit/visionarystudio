# Design: Launch AI Provider Selectors

## Technical Approach

Add two `CustomSelect` selectors to the launch top-card filter row so users can pick the text/planning AI and the image AI independently. Persist both choices inside the existing `AiConfig` shape, migrate legacy configs that only have `selectedProvider`, and wire a new `ImageProviderFactory` (mirroring `ProviderFactory`) through the DI container. Image generation keeps forwarding reference images as base64 `data:image/*` URLs; only the selected `AiImageProvider` instance changes.

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Provider IDs | Keep text IDs in `AiProviderId`; add `AiImageProviderId` in `domain/ai-image`. | Put both in `domain/ai`. | Image and text are separate ports; separate types prevent leaking text defaults into image factory. |
| Config shape | Extend `AiConfig` with `selectedTextProvider` and `selectedImageProvider`; keep legacy `selectedProvider` optional. | Two separate config files. | Reuses existing repository/LocalStorage plumbing and makes migration additive. |
| Image factory | New `ImageProviderFactory` in `infrastructure/ai-image/providers`. | Put logic inside `ProviderFactory`. | Mirrors existing text factory and keeps image concerns isolated. |
| Unconfigured UX | Extend `CustomSelect` to support disabled options; disabled providers cannot be selected. | Always show toast on selection. | Prevents invalid state at the UI level; toast still available if a configured provider becomes unavailable at runtime. |
| Service lifecycle | Recreate `AiGenerationService` and `ImageGenerationService` when selected providers change. | Pass factory into services. | Simpler, matches current class-based services, and avoids refactoring service internals. |

## Data Flow

1. `ProductLaunchPanel` loads `AiConfig` from `aiContainer.configRepository`.
2. The panel derives selector options from factory registries and marks unconfigured providers disabled.
3. On change, the panel saves the new selection back to the repository and recreates the corresponding service via the container.
4. AI generation uses the service built from the selected provider.
5. Reference images flow unchanged through `ImageGenerationService.generate` to `AiImageProvider.generateImage`.

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/domain/ai/models/AiConfig.ts` | Modify | Add `selectedTextProvider`, `selectedImageProvider`, widen `providers` record key union. |
| `src/domain/ai-image/models/AiImageProviderId.ts` | Create | First-slice image provider ID type: `'gemini-image'`. |
| `src/infrastructure/ai-image/providers/ImageProviderFactory.ts` | Create | Builds `AiImageProvider` from `selectedImageProvider`. |
| `src/infrastructure/ai-image/providers/GeminiImageProvider.ts` | Modify | Change `id` to `'gemini-image'` so factory mapping is consistent. |
| `src/infrastructure/ai/providers/ProviderFactory.ts` | Modify | Accept optional `id` and resolve from `selectedTextProvider` / legacy `selectedProvider`. |
| `src/infrastructure/container.ts` | Modify | Add `createImageProvider()` and `createImageGenerationService()`. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.ts` | Modify | Migrate legacy shape; default missing fields. |
| `src/components/CustomSelect.tsx` | Modify | Add `disabled` option support. |
| `src/components/ProductLaunch.tsx` | Modify | Render selectors, load/save config, recreate services on selection change. |
| `src/infrastructure/ai/repositories/LocalStorageConfigRepository.test.ts` | Create | Migration + round-trip tests. |
| `src/infrastructure/ai/providers/ProviderFactory.test.ts` | Create | Text provider creation tests. |
| `src/infrastructure/ai-image/providers/ImageProviderFactory.test.ts` | Create | Image provider creation tests. |

## Interfaces / Contracts

```ts
// src/domain/ai/models/AiConfig.ts
export type AiProviderId = 'gemini-text' | 'nano-banana-pro' | 'openai';

export type AiImageProviderId = 'gemini-image'; // first slice only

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
| Unit | `ProviderFactory` | Returns correct class for `gemini-text`/`nano-banana-pro`; throws for unsupported ID. |
| Unit | `ImageProviderFactory` | Returns `GeminiImageProvider` for `gemini-image`; uses config `baseUrl`; throws for unsupported ID. |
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
  participant PL as ProductLaunchPanel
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

- [ ] Is the duplicate Gemini text entry a duplicate label or a distinct model/variant?
- [ ] Should unconfigured providers be visibly disabled, hidden, or selectable with a toast?
- [ ] Does NanoBanana Pro have a working image-generation route, or should it stay disabled in the image selector for now?
