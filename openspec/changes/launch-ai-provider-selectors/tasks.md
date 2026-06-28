# Tasks: Launch AI Provider Selectors

## Review Workload Forecast

| Field | Value |
|---|---|
| Estimated changed lines | 350–420 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1: domain/config/factories/tests → PR 2: UI wiring/selectors/modal cleanup |
| Delivery strategy | ask-always |
| Chain strategy | stacked-to-main (pending confirmation) |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|---|---|---|---|
| 1 | Domain types, registries, config migration, factories, container, tests | PR 1 | Foundation; no UI changes |
| 2 | CustomSelect disabled support, ProductLaunch selectors, ImageGenerationModal cleanup | PR 2 | Depends on PR 1 |

## Phase 1: Foundation & Decisions

- [x] 1.1 Create `src/domain/ai/models/AiProviderRegistry.ts` with text provider labels (`Gemini`, `Kimi 2.7 Code`, `MiniMax`) and configured-vs-disabled rule.
- [x] 1.2 Create `src/domain/ai-image/models/AiImageProviderRegistry.ts` with image provider labels (`Gemini`, `ChatGPT Image`) and configured-vs-disabled rule.
- [x] 1.3 Extend `AiConfig` with `selectedTextProvider`, `selectedImageProvider`, and optional legacy `selectedProvider`.

## Phase 2: Config & Factories

- [x] 2.1 Migrate `LocalStorageConfigRepository.load()` to normalize legacy config and default missing fields.
- [x] 2.2 Create `src/domain/ai-image/models/AiImageProviderId.ts` with `'gemini-image' | 'chatgpt-image'`.
- [x] 2.3 Update `GeminiImageProvider.id` to `'gemini-image'`.
- [x] 2.4 Create `ImageProviderFactory` and expose `createImageProvider()` / `createImageGenerationService()` in `container.ts`.
- [x] 2.5 Update `ProviderFactory.create()` to accept optional `id` and resolve `selectedTextProvider ?? selectedProvider`.

## Phase 3: UI Components

- [x] 3.1 Add `disabled` option support to `CustomSelect.tsx`.
- [x] 3.2 Render text/image provider selectors in `ProductLaunch.tsx` top-card control row, marking unconfigured providers disabled.
- [x] 3.3 Persist selection changes via `configRepository.save()` and recreate `aiService`/`imageGenService` from `aiContainer`.
- [x] 3.4 Remove provider selector/label from `src/presentation/ai-image/components/ImageGenerationModal.tsx`; keep reference images, effort, aspect ratio, and prompt.

## Phase 4: Tests & Verification

- [x] 4.1 Add `LocalStorageConfigRepository.test.ts` covering legacy migration and round-trip.
- [x] 4.2 Add `ProviderFactory.test.ts` covering text provider resolution and unsupported IDs.
- [x] 4.3 Add `ImageProviderFactory.test.ts` covering image provider creation and disabled `chatgpt-image`.
- [x] 4.4 Run `tsc --noEmit`, `pnpm test`, `pnpm build`; verify reference-image pass-through is unchanged.

## Phase 5: Risk Tracing

- [x] 5.1 Record final decisions for provider lists, unconfigured-provider UX, legacy migration, and reference-image payload limits in code comments or follow-up issues.
