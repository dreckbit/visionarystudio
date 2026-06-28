import { AiConfig } from '@/domain/ai/models/AiConfig';
import {
  TEXT_PROVIDER_REGISTRY,
  isTextProviderConfigured
} from '@/domain/ai/models/AiProviderRegistry';
import {
  IMAGE_PROVIDER_REGISTRY,
  isImageProviderConfigured
} from '@/domain/ai-image/models/AiImageProviderRegistry';

export interface ProviderSelectorOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function buildTextProviderOptions(config: AiConfig): ProviderSelectorOption[] {
  return TEXT_PROVIDER_REGISTRY.map(entry => ({
    value: entry.id,
    label: entry.label,
    disabled: !isTextProviderConfigured(config, entry.id)
  }));
}

export function buildImageProviderOptions(config: AiConfig): ProviderSelectorOption[] {
  return IMAGE_PROVIDER_REGISTRY.map(entry => ({
    value: entry.id,
    label: entry.label,
    disabled: !isImageProviderConfigured(config, entry.id)
  }));
}
