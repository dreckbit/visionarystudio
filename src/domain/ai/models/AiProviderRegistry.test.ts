import { describe, it, expect } from 'vitest';
import {
  TEXT_PROVIDER_REGISTRY,
  getTextProviderLabel,
  isTextProviderConfigured
} from './AiProviderRegistry';
import { AiConfig } from './AiConfig';

describe('AiProviderRegistry', () => {
  it('lists the three text providers with stable ids and labels', () => {
    expect(TEXT_PROVIDER_REGISTRY).toHaveLength(3);
    expect(TEXT_PROVIDER_REGISTRY.map(p => p.id)).toEqual([
      'gemini-text',
      'kimi-2.7-code',
      'minimax'
    ]);
    expect(TEXT_PROVIDER_REGISTRY.map(p => p.label)).toEqual([
      'Gemini',
      'Kimi 2.7 Code',
      'MiniMax'
    ]);
  });

  it('returns the display label for a provider id', () => {
    expect(getTextProviderLabel('gemini-text')).toBe('Gemini');
    expect(getTextProviderLabel('kimi-2.7-code')).toBe('Kimi 2.7 Code');
    expect(getTextProviderLabel('minimax')).toBe('MiniMax');
  });

  it('considers gemini-text configured by default in this slice', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(isTextProviderConfigured(config, 'gemini-text')).toBe(true);
  });

  it('considers kimi-2.7-code and minimax disabled until configured', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(isTextProviderConfigured(config, 'kimi-2.7-code')).toBe(false);
    expect(isTextProviderConfigured(config, 'minimax')).toBe(false);
  });

  it('enables a non-default provider when a non-empty provider config is present', () => {
    const config: AiConfig = {
      selectedTextProvider: 'kimi-2.7-code',
      selectedImageProvider: 'gemini-image',
      providers: {
        'kimi-2.7-code': { baseUrl: 'http://localhost' }
      }
    };

    expect(isTextProviderConfigured(config, 'kimi-2.7-code')).toBe(true);
  });

  it('treats an empty provider config as unconfigured for non-default providers', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {
        'kimi-2.7-code': {}
      }
    };

    expect(isTextProviderConfigured(config, 'kimi-2.7-code')).toBe(false);
  });
});
