import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GeminiImageProvider } from './GeminiImageProvider';

const mockOkResponse = (body: unknown) =>
  Promise.resolve({
    ok: true,
    json: async () => body,
  });

describe('GeminiImageProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockImplementation(() =>
      mockOkResponse({
        imageData: 'base64-image-data',
        mimeType: 'image/png',
        stepText: 'step text',
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes the gemini-image provider id', () => {
    const provider = new GeminiImageProvider();
    expect(provider.id).toBe('gemini-image');
  });

  it('uses gemini-3.1-flash-image as the default model for low effort', async () => {
    const provider = new GeminiImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'low',
      aspectRatio: '1:1',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.model).toBe('gemini-3.1-flash-image');
  });

  it('uses gemini-3.1-flash-image as the default model for medium effort', async () => {
    const provider = new GeminiImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'medium',
      aspectRatio: '1:1',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.model).toBe('gemini-3.1-flash-image');
  });

  it('uses gemini-3.1-flash-image as the default model for high effort', async () => {
    const provider = new GeminiImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'high',
      aspectRatio: '1:1',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.model).toBe('gemini-3.1-flash-image');
  });

  it('uses the override model when provided', async () => {
    const provider = new GeminiImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'low',
      aspectRatio: '1:1',
      model: 'custom-model',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.model).toBe('custom-model');
  });
});
