import { AiConfig } from '@/domain/ai/models/AiConfig';
import { AiImageProviderId } from './AiImageProviderId';

export interface ImageProviderEntry {
  id: AiImageProviderId;
  label: string;
}

export const IMAGE_PROVIDER_REGISTRY: ImageProviderEntry[] = [
  { id: 'gemini-image', label: 'Gemini' },
  { id: 'chatgpt-image', label: 'ChatGPT Image' },
];

const CONFIGURED_BY_DEFAULT: ReadonlySet<AiImageProviderId> = new Set(['gemini-image']);

export function getImageProviderLabel(id: AiImageProviderId): string {
  return IMAGE_PROVIDER_REGISTRY.find(p => p.id === id)?.label ?? id;
}

function hasMeaningfulConfig(config?: Record<string, unknown>): boolean {
  if (!config) return false;
  return Object.keys(config).length > 0;
}

/**
 * An image provider is considered configured when it is enabled by default in
 * this slice (Gemini) or when the user has saved a non-empty configuration
 * object for it. ChatGPT Image remains disabled until its backend and API key
 * are configured.
 */
export function isImageProviderConfigured(
  config: AiConfig,
  id: AiImageProviderId
): boolean {
  if (CONFIGURED_BY_DEFAULT.has(id)) return true;
  return hasMeaningfulConfig(config.providers[id] as Record<string, unknown> | undefined);
}
