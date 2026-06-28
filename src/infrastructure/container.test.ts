import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createContainer } from './container';
import { GeminiTextProvider } from './ai/providers/GeminiTextProvider';
import { GeminiImageProvider } from './ai-image/providers/GeminiImageProvider';
import { ImageGenerationService } from '@/application/ai-image/ImageGenerationService';
import { LocalStorageConfigRepository } from './ai/repositories/LocalStorageConfigRepository';

describe('AppContainer', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      store: {} as Record<string, string>,
      getItem(key: string) {
        return this.store[key] ?? null;
      },
      setItem(key: string, value: string) {
        this.store[key] = value;
      },
      removeItem(key: string) {
        delete this.store[key];
      },
      clear() {
        this.store = {};
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exposes a LocalStorage config repository', () => {
    const container = createContainer();
    expect(container.configRepository).toBeInstanceOf(LocalStorageConfigRepository);
  });

  it('creates the selected text provider', async () => {
    const container = createContainer();
    const provider = await container.createProvider();

    expect(provider).toBeInstanceOf(GeminiTextProvider);
    expect(provider.id).toBe('gemini-text');
  });

  it('creates the selected image provider', async () => {
    const container = createContainer();
    const provider = await container.createImageProvider();

    expect(provider).toBeInstanceOf(GeminiImageProvider);
    expect(provider.id).toBe('gemini-image');
  });

  it('creates an image generation service wired to the selected provider', async () => {
    const container = createContainer();
    const service = await container.createImageGenerationService();

    expect(service).toBeInstanceOf(ImageGenerationService);
  });
});
