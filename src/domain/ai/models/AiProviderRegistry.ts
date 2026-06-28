import { AiConfig, AiProviderId } from './AiConfig';

export interface TextProviderEntry {
  id: AiProviderId;
  label: string;
}

export const TEXT_PROVIDER_REGISTRY: TextProviderEntry[] = [
  { id: 'gemini-text', label: 'Gemini' },
  { id: 'kimi-2.7-code', label: 'Kimi 2.7 Code' },
  { id: 'minimax', label: 'MiniMax' },
];

const CONFIGURED_BY_DEFAULT: ReadonlySet<AiProviderId> = new Set(['gemini-text']);

export function getTextProviderLabel(id: AiProviderId): string {
  return TEXT_PROVIDER_REGISTRY.find(p => p.id === id)?.label ?? id;
}

function hasMeaningfulConfig(config?: Record<string, unknown>): boolean {
  if (!config) return false;
  return Object.keys(config).length > 0;
}

/**
 * A text provider is considered configured when it is enabled by default in
 * this slice (Gemini) or when the user has saved a non-empty configuration
 * object for it. Kimi 2.7 Code and MiniMax remain disabled until backends and
 * keys are configured.
 */
export function isTextProviderConfigured(
  config: AiConfig,
  id: AiProviderId
): boolean {
  if (CONFIGURED_BY_DEFAULT.has(id)) return true;
  return hasMeaningfulConfig(config.providers[id] as Record<string, unknown> | undefined);
}
