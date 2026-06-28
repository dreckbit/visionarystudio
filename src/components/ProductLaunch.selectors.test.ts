import { describe, it, expect } from 'vitest';
import { buildTextProviderOptions, buildImageProviderOptions } from './ProductLaunch.selectors';
import { AiConfig } from '@/domain/ai/models/AiConfig';

describe('ProductLaunch selectors', () => {
  const baseConfig: AiConfig = {
    selectedTextProvider: 'gemini-text',
    selectedImageProvider: 'gemini-image',
    providers: {}
  };

  it('builds text provider options with Gemini enabled and others disabled', () => {
    const options = buildTextProviderOptions(baseConfig);

    expect(options).toHaveLength(3);
    expect(options.map(o => o.value)).toEqual(['gemini-text', 'kimi-2.7-code', 'minimax']);
    expect(options.find(o => o.value === 'gemini-text')?.disabled).toBe(false);
    expect(options.find(o => o.value === 'kimi-2.7-code')?.disabled).toBe(true);
    expect(options.find(o => o.value === 'minimax')?.disabled).toBe(true);
  });

  it('builds image provider options with Gemini enabled and ChatGPT disabled', () => {
    const options = buildImageProviderOptions(baseConfig);

    expect(options).toHaveLength(2);
    expect(options.map(o => o.value)).toEqual(['gemini-image', 'chatgpt-image']);
    expect(options.find(o => o.value === 'gemini-image')?.disabled).toBe(false);
    expect(options.find(o => o.value === 'chatgpt-image')?.disabled).toBe(true);
  });

  it('respects a non-default provider config as enabled', () => {
    const config: AiConfig = {
      ...baseConfig,
      providers: {
        'chatgpt-image': { baseUrl: 'http://localhost' }
      }
    };

    const options = buildImageProviderOptions(config);

    expect(options.find(o => o.value === 'chatgpt-image')?.disabled).toBe(false);
  });
});
