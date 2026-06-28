# Tasks: Launch AI Provider Selectors

## Review Workload Forecast

| Field | Value |
|---|---|
| Estimated changed lines | 380–430 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1: domain/config/factories/tests → PR 2: UI wiring/selectors |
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
| 2 | CustomSelect disabled support and ProductLaunch selector wiring | PR 2 | Depends on PR 1 |

## Hotfix: Gemini Image Proxy Response Parsing

- [x] H.1 Update `server/src/index.ts` Gemini image endpoint to parse `steps[].content` and `output_image` response shapes, log response status, and return 500 when no image data is found.
- [x] H.2 Update `src/infrastructure/ai-image/providers/GeminiImageProvider.ts` so all efforts default to `gemini-3.1-flash-image`.
- [x] H.3 Add co-located unit tests for `GeminiImageProvider` default model mapping.

## Phase 1: Foundation & Decisions

- [ ] 1.1 Create `src/domain/ai/models/AiProviderRegistry.ts` and `src/domain/ai-image/models/AiImageProviderRegistry.ts` with provider labels and the configured-vs-disabled rule.
- [ ] 1.2 Confirm duplicate-Gemini intent with stakeholder before rendering UI labels.
- [ ] 1.3 Extend `AiConfig` with `selectedTextProvider`, `selectedImageProvider`, and optional legacy `selectedProvider`.

## Phase 2: Config & Factories

- [ ] 2.1 Migrate `LocalStorageConfigRepository.load()` to normalize legacy config and default missing fields.
- [ ] 2.2 Create `src/domain/ai-image/models/AiImageProviderId.ts`.
- [ ] 2.3 Update `GeminiImageProvider.id` to `'gemini-image'`.
- [ ] 2.4 Create `ImageProviderFactory` and expose `createImageProvider()` / `createImageGenerationService()` in `container.ts`.
- [ ] 2.5 Update `ProviderFactory.create()` to accept optional `id` and resolve `selectedTextProvider ?? selectedProvider`.

## Phase 3: UI Components

- [ ] 3.1 Add `disabled` option support to `CustomSelect.tsx`.
- [ ] 3.2 Render text/image provider selectors in `ProductLaunch.tsx` top-card control row, marking unconfigured providers disabled.
- [ ] 3.3 Persist selection changes via `configRepository.save()` and recreate `aiService`/`imageGenService` from `aiContainer`.

## Phase 4: Tests & Verification

- [ ] 4.1 Add `LocalStorageConfigRepository.test.ts` covering legacy migration and round-trip.
- [ ] 4.2 Add `ProviderFactory.test.ts` covering text provider resolution and unsupported IDs.
- [ ] 4.3 Add `ImageProviderFactory.test.ts` covering image provider creation.
- [ ] 4.4 Run `tsc --noEmit`, `pnpm test`, `pnpm build`; verify reference-image pass-through is unchanged.

## Phase 5: Risk Tracing

- [ ] 5.1 Record final decisions for duplicate Gemini, unconfigured-provider UX, legacy migration, and reference-image payload limits in code comments or follow-up issues.
