# Spec: AI Text Provider Selection

## Purpose

Define how users choose the text/planning AI provider from the launch top card and how that choice is persisted and used by generation services.

## Requirements

### Requirement: Text provider selector in launch top card

The launch top card MUST render a text/planning AI selector alongside the existing filter controls, reusing the application's standard dropdown component. The selector MUST list every text provider declared in the application configuration using the provider's stable ID as the option value and its display label as the option label. For the first slice, the selector MUST include `gemini-text`, `kimi-2.7-code`, and `minimax`.

### Requirement: Extend `AiConfig` for text provider selection

`AiConfig` MUST be extended with `selectedTextProvider: AiProviderId`. The existing `selectedProvider` field SHOULD be treated as the legacy fallback for migration and SHOULD NOT be required after migration.

### Requirement: Persist selected text provider

When the user changes the text provider, the system MUST save `selectedTextProvider` in `AiConfig` through the config repository. The selection MUST survive a page reload. If no selection is stored, the default value MUST be `gemini-text`.

### Requirement: Text provider factory contract

`ProviderFactory` MUST create an `AiProvider` instance for the ID stored in `AiConfig.selectedTextProvider`. The application container SHALL expose a factory that resolves the selected text provider from the current config.

### Requirement: Unconfigured text providers

Providers that are not configured MUST be visually disabled in the selector. Disabled options MUST NOT be selectable, MUST NOT trigger a toast, and MUST NOT initiate generation with that provider.

### Requirement: New products use current provider

If a product has not yet generated text, the system MUST use whichever text provider is configured at the moment generation is triggered.

## Scenarios

#### Scenario: User switches working text provider

- GIVEN the launch top card is rendered and `gemini-text` is configured
- WHEN the user selects `gemini-text` from the text-provider selector
- THEN `AiConfig.selectedTextProvider` is persisted
- AND subsequent text/planning generation uses the Gemini text provider

#### Scenario: Legacy config migration

- GIVEN a legacy `AiConfig` that only contains `selectedProvider: 'gemini-text'`
- WHEN the repository loads the config
- THEN `selectedTextProvider` is set to `gemini-text`
- AND existing provider settings are preserved

#### Scenario: Unconfigured provider is disabled

- GIVEN the selector shows `kimi-2.7-code` and it is not configured
- WHEN the dropdown renders
- THEN `kimi-2.7-code` is visibly disabled
- AND the user cannot select it
- AND no toast appears

#### Scenario: New product uses configured provider

- GIVEN a product has not generated text
- WHEN text generation is triggered
- THEN the currently configured `selectedTextProvider` is used
