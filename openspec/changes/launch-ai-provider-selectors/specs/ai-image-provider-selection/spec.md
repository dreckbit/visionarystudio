# Spec: AI Image Provider Selection

## Purpose

Define how users choose the image AI provider from the launch top card and how that choice is persisted, instantiated, and used for image generation including reference-image pass-through.

## Requirements

### Requirement: Image provider selector in launch top card

The launch top card MUST render an image AI selector alongside the text-provider selector, reusing the application's standard dropdown component. The selector MUST list every image provider declared in the application configuration using the provider's stable ID as the option value and its display label as the option label. For the first slice, the selector MUST include the working provider `gemini-image`. Unconfigured or future providers MUST be disabled or trigger the unconfigured-provider toast on selection.

### Requirement: Extend `AiConfig` for image provider selection

`AiConfig` MUST be extended with `selectedImageProvider: AiImageProviderId`. If no selection is stored, the default value MUST be `gemini-image` so legacy behavior matches the previous hard-coded Gemini image provider.

### Requirement: Persist selected image provider

When the user changes the image provider, the system MUST save `selectedImageProvider` in `AiConfig` through the config repository. The selection MUST survive a page reload.

### Requirement: Image provider factory and wiring

An `ImageProviderFactory` MUST create an `AiImageProvider` instance for the ID stored in `AiConfig.selectedImageProvider`. The application container SHALL expose a factory that resolves the selected image provider from the current config. `ProductLaunch` MUST instantiate `ImageGenerationService` with the selected image provider instead of a hard-coded provider.

### Requirement: Reference-image pass-through

Regardless of the selected image provider, `ImageGenerationService` MUST forward valid base64 `data:image/*` reference images to `AiImageProvider.generateImage` as `sourceImages`. Invalid or non-image entries MUST be filtered out, preserving existing behavior.

### Requirement: Independent selection

The image provider selection MUST be independent of the text provider selection; changing one MUST NOT change the other.

## Scenarios

#### Scenario: Default image generation uses selected provider

- GIVEN the user has selected `gemini-image`
- WHEN image generation is triggered for a launch stage
- THEN `ImageGenerationService` uses the Gemini image provider
- AND any reference images are included in the generation request

#### Scenario: Legacy config defaults image provider

- GIVEN there is no stored `selectedImageProvider`
- WHEN the image service is initialized
- THEN the default image provider is `gemini-image`
- AND image generation works without user action

#### Scenario: Unconfigured image provider selected

- GIVEN the selector shows an unconfigured image provider
- WHEN the user selects it
- THEN a "Provider not configured" toast appears
- AND the image generation service continues to use the previously selected provider

#### Scenario: Reference images pass through

- GIVEN a launch stage has reference images as `data:image/png;base64,...`
- WHEN image generation runs
- THEN the request to the selected image provider includes those images
- AND the generated image is stored on the stage item as before
