import { describe, it, expect } from 'vitest';
import { ProviderFactory } from './ProviderFactory';
import { GeminiTextProvider } from './GeminiTextProvider';
import { AiConfig } from '@/domain/ai/models/AiConfig';

describe('ProviderFactory', () => {
  it('creates GeminiTextProvider from selectedTextProvider', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    const provider = ProviderFactory.create(config);

    expect(provider).toBeInstanceOf(GeminiTextProvider);
    expect(provider.id).toBe('gemini-text');
  });

  it('creates provider for the id passed explicitly', () => {
    const config: AiConfig = {
      selectedTextProvider: 'kimi-2.7-code',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    const provider = ProviderFactory.create(config, 'gemini-text');

    expect(provider.id).toBe('gemini-text');
  });

  it('falls back to legacy selectedProvider when selectedTextProvider is missing', () => {
    const config = {
      selectedProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    } as AiConfig;

    const provider = ProviderFactory.create(config);

    expect(provider.id).toBe('gemini-text');
  });

  it('passes baseUrl from provider config', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {
        'gemini-text': { baseUrl: 'http://localhost:3001' }
      }
    };

    const provider = ProviderFactory.create(config);

    expect(provider).toBeInstanceOf(GeminiTextProvider);
  });

  it('throws for unsupported text provider ids', () => {
    const config = {
      selectedTextProvider: 'minimax',
      selectedImageProvider: 'gemini-image',
      providers: {}
    } as AiConfig;

    expect(() => ProviderFactory.create(config)).toThrow('Proveedor no soportado: minimax');
  });
});
