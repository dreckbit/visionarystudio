import { describe, it, expect } from 'vitest';
import type { AiConfig, AiProviderId, AiImageProviderId } from './AiConfig';

describe('AiConfig', () => {
  it('supports legacy selectedProvider and new provider keys', () => {
    const legacy: AiConfig = {
      selectedProvider: 'gemini-text',
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(legacy.selectedProvider).toBe('gemini-text');
    expect(legacy.selectedTextProvider).toBe('gemini-text');
    expect(legacy.selectedImageProvider).toBe('gemini-image');
  });

  it('allows provider configs for both text and image provider ids', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'chatgpt-image',
      providers: {
        'gemini-text': { model: 'gemini-2.0-flash' },
        'gemini-image': { model: 'gemini-3.1-flash-image' },
        'chatgpt-image': { baseUrl: 'http://localhost' }
      }
    };

    expect(config.providers['gemini-text']?.model).toBe('gemini-2.0-flash');
    expect(config.providers['gemini-image']?.model).toBe('gemini-3.1-flash-image');
    expect(config.providers['chatgpt-image']?.baseUrl).toBe('http://localhost');
  });

  it('does not require selectedProvider after migration', () => {
    const config: AiConfig = {
      selectedTextProvider: 'kimi-2.7-code',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(config.selectedProvider).toBeUndefined();
  });
});
