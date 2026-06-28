import { describe, it, expect } from 'vitest';
import {
  IMAGE_PROVIDER_REGISTRY,
  getImageProviderLabel,
  isImageProviderConfigured
} from './AiImageProviderRegistry';
import { AiConfig } from '@/domain/ai/models/AiConfig';

describe('AiImageProviderRegistry', () => {
  it('lists the two image providers with stable ids and labels', () => {
    expect(IMAGE_PROVIDER_REGISTRY).toHaveLength(2);
    expect(IMAGE_PROVIDER_REGISTRY.map(p => p.id)).toEqual([
      'gemini-image',
      'chatgpt-image'
    ]);
    expect(IMAGE_PROVIDER_REGISTRY.map(p => p.label)).toEqual([
      'Gemini',
      'ChatGPT Image'
    ]);
  });

  it('returns the display label for a provider id', () => {
    expect(getImageProviderLabel('gemini-image')).toBe('Gemini');
    expect(getImageProviderLabel('chatgpt-image')).toBe('ChatGPT Image');
  });

  it('considers gemini-image configured by default in this slice', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(isImageProviderConfigured(config, 'gemini-image')).toBe(true);
  });

  it('considers chatgpt-image disabled until configured', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(isImageProviderConfigured(config, 'chatgpt-image')).toBe(false);
  });

  it('enables chatgpt-image when a non-empty provider config is present', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'chatgpt-image',
      providers: {
        'chatgpt-image': { baseUrl: 'http://localhost' }
      }
    };

    expect(isImageProviderConfigured(config, 'chatgpt-image')).toBe(true);
  });
});
