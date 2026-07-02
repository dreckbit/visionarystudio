import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GeminiTextProvider } from './GeminiTextProvider';
import { AiProviderError } from '@/domain/ai/errors/AiError';

describe('GeminiTextProvider', () => {
  const baseUrl = 'http://localhost:3000';

  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        content: 'Generated text',
        usage: { totalTokens: 100 },
      }),
    });
  });

  it('defaults to gemini-3.1-thinking and temperature 0.7 when caller omits them', async () => {
    const provider = new GeminiTextProvider(baseUrl);
    await provider.generate({
      systemPrompt: 'system',
      userPrompt: 'user',
    });

    const body = JSON.parse((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    expect(body.model).toBe('gemini-3.1-thinking');
    expect(body.temperature).toBe(0.7);
  });

  it('uses caller-provided model and temperature when present', async () => {
    const provider = new GeminiTextProvider(baseUrl);
    await provider.generate({
      systemPrompt: 'system',
      userPrompt: 'user',
      model: 'custom-model',
      temperature: 0.3,
    });

    const body = JSON.parse((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    expect(body.model).toBe('custom-model');
    expect(body.temperature).toBe(0.3);
  });

  it('defaults maxTokens to 4096 when omitted', async () => {
    const provider = new GeminiTextProvider(baseUrl);
    await provider.generate({
      systemPrompt: 'system',
      userPrompt: 'user',
    });

    const body = JSON.parse((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    expect(body.maxTokens).toBe(4096);
  });

  it('passes through responseFormat and thinking fields', async () => {
    const provider = new GeminiTextProvider(baseUrl);
    await provider.generate({
      systemPrompt: 'system',
      userPrompt: 'user',
      responseFormat: 'json',
      thinking: { budgetTokens: 1024, includeThoughts: true },
    });

    const body = JSON.parse((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    expect(body.responseFormat).toBe('json');
    expect(body.thinking).toEqual({ budgetTokens: 1024, includeThoughts: true });
  });

  it('returns the parsed response including thoughts when provided', async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        content: 'Final answer',
        thoughts: 'Reasoning trace',
        usage: { totalTokens: 150, thoughtsTokens: 50 },
      }),
    });

    const provider = new GeminiTextProvider(baseUrl);
    const response = await provider.generate({
      systemPrompt: 'system',
      userPrompt: 'user',
    });

    expect(response.content).toBe('Final answer');
    expect(response.thoughts).toBe('Reasoning trace');
    expect(response.usage).toEqual({ totalTokens: 150, thoughtsTokens: 50 });
  });

  it('throws AiProviderError when the API returns a non-ok response', async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'model overloaded' }),
    });

    const provider = new GeminiTextProvider(baseUrl);
    await expect(
      provider.generate({ systemPrompt: 'system', userPrompt: 'user' })
    ).rejects.toThrow(AiProviderError);
  });
});
