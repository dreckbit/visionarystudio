import { describe, it, expect } from 'vitest';
import { ImageProviderFactory } from './ImageProviderFactory';
import { GeminiImageProvider } from './GeminiImageProvider';
import { ChatGPTImageProvider } from './ChatGPTImageProvider';
import { AiConfig } from '@/domain/ai/models/AiConfig';

describe('ImageProviderFactory', () => {
  it('creates GeminiImageProvider from selectedImageProvider', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    const provider = ImageProviderFactory.create(config);

    expect(provider).toBeInstanceOf(GeminiImageProvider);
    expect(provider.id).toBe('gemini-image');
  });

  it('creates ChatGPTImageProvider from selectedImageProvider', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'chatgpt-image',
      providers: {}
    };

    const provider = ImageProviderFactory.create(config);

    expect(provider).toBeInstanceOf(ChatGPTImageProvider);
    expect(provider.id).toBe('chatgpt-image');
  });

  it('creates provider for the id passed explicitly', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'chatgpt-image',
      providers: {}
    };

    const provider = ImageProviderFactory.create(config, 'gemini-image');

    expect(provider.id).toBe('gemini-image');
  });

  it('passes baseUrl from provider config', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {
        'gemini-image': { baseUrl: 'http://localhost:3001' }
      }
    };

    const provider = ImageProviderFactory.create(config);

    expect(provider).toBeInstanceOf(GeminiImageProvider);
  });

  it('throws for unsupported image provider ids', () => {
    const config: AiConfig = {
      selectedTextProvider: 'gemini-text',
      selectedImageProvider: 'gemini-image',
      providers: {}
    };

    expect(() => ImageProviderFactory.create(config, 'unsupported-image' as any)).toThrow('Image provider not supported: unsupported-image');
  });
});
