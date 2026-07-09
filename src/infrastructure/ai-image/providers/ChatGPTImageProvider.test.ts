import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ChatGPTImageProvider } from './ChatGPTImageProvider';

const mockOkResponse = (body: unknown) =>
  Promise.resolve({
    ok: true,
    json: async () => body,
  });

describe('ChatGPTImageProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockImplementation(() =>
      mockOkResponse({
        imageData: 'base64-image-data',
        mimeType: 'image/png',
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes the chatgpt-image provider id', () => {
    const provider = new ChatGPTImageProvider();
    expect(provider.id).toBe('chatgpt-image');
  });

  it('uses gpt-image-2 as the default model', async () => {
    const provider = new ChatGPTImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'low',
      aspectRatio: '1:1',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.model).toBe('gpt-image-2');
  });

  it('maps aspect ratios to gpt-image-2 sizes', async () => {
    const provider = new ChatGPTImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'low',
      aspectRatio: '16:9',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.size).toBe('1536x864');
    expect(body.quality).toBe('low');
  });

  it('uses the override model when provided', async () => {
    const provider = new ChatGPTImageProvider('http://localhost');

    await provider.generateImage({
      prompt: 'a cat',
      effort: 'low',
      aspectRatio: '1:1',
      model: 'gpt-image-1',
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(init.body as string);

    expect(body.model).toBe('gpt-image-1');
  });

  it('throws an AiProviderError on non-ok responses', async () => {
    globalThis.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: false,
        status: 500,
        json: async () => ({ error: 'OpenAI failure' }),
      })
    );

    const provider = new ChatGPTImageProvider('http://localhost');

    await expect(provider.generateImage({
      prompt: 'a cat',
      effort: 'low',
      aspectRatio: '1:1',
    })).rejects.toThrow('OpenAI failure');
  });
});
