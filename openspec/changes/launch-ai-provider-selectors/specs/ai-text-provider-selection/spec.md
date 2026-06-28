# Spec: AI Text Provider Selection

## Purpose

Define how users choose the text/planning AI provider from the launch top card and how that choice is persisted and used by generation services.

## Requirements

### Requirement: Text provider selector in launch top card

The launch top card MUST render a text/planning AI selector alongside the existing filter controls, reusing the application's standard dropdown component. The selector MUST list every text provider declared in the application configuration using the provider's stable ID as the option value and its display label as the option label. For the first slice, the selector MUST include the working providers `gemini-text` and `nano-banana-pro`. A second Gemini entry MAY be exposed as a distinct value that maps to the existing Gemini text adapter until the duplicate intent is clarified.

### Requirement: Extend `AiConfig` for text provider selection

`AiConfig` MUST be extended with `selectedTextProvider: AiProviderId`. The existing `selectedProvider` field SHOULD be treated as the legacy fallback for migration and SHOULD NOT be required after migration.

### Requirement: Persist selected text provider

When the user changes the text provider, the system MUST save `selectedTextProvider` in `AiConfig` through the config repository. The selection MUST survive a page reload. If no selection is stored, the default value MUST be `gemini-text`.

### Requirement: Text provider factory contract

`ProviderFactory` MUST create an `AiProvider` instance for the ID stored in `AiConfig.selectedTextProvider`. The application container SHALL expose a factory that resolves the selected text provider from the current config.

### Requirement: Unconfigured text providers

Providers that are not configured MUST be visually disabled in the selector OR, if visible and selectable, selecting one MUST show a "Provider not configured" toast and MUST NOT initiate generation with that provider.

## Scenarios

#### Scenario: User switches working text provider

- GIVEN the launch top card is rendered
- WHEN the user selects `nano-banana-pro` from the text-provider selector
- THEN `AiConfig.selectedTextProvider` is persisted
- AND subsequent text/planning generation uses the NanoBanana provider

#### Scenario: Legacy config migration

- GIVEN a legacy `AiConfig` that only contains `selectedProvider: 'nano-banana-pro'`
- WHEN the repository loads the config
- THEN `selectedTextProvider` is set to `nano-banana-pro`
- AND existing provider settings are preserved

#### Scenario: Unconfigured provider selected

- GIVEN the selector shows an unconfigured provider
- WHEN the user selects it
- THEN a "Provider not configured" toast appears
- AND the active generation provider remains unchanged
