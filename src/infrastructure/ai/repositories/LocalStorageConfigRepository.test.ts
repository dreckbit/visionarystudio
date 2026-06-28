import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LocalStorageConfigRepository } from './LocalStorageConfigRepository';
import { AiConfig } from '@/domain/ai/models/AiConfig';

const STORAGE_KEY = 'visionarystudio:ai-config:v1';

describe('LocalStorageConfigRepository', () => {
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

  it('returns defaults when localStorage is empty', async () => {
    const repo = new LocalStorageConfigRepository();
    const config = await repo.load();

    expect(config.selectedTextProvider).toBe('gemini-text');
    expect(config.selectedImageProvider).toBe('gemini-image');
    expect(config.providers).toEqual({});
  });

  it('migrates legacy config with only selectedProvider', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ selectedProvider: 'gemini-text', providers: {} })
    );

    const repo = new LocalStorageConfigRepository();
    const config = await repo.load();

    expect(config.selectedProvider).toBe('gemini-text');
    expect(config.selectedTextProvider).toBe('gemini-text');
    expect(config.selectedImageProvider).toBe('gemini-image');
  });

  it('migrates legacy selectedProvider to gemini-text when unknown', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ selectedProvider: 'openai', providers: {} })
    );

    const repo = new LocalStorageConfigRepository();
    const config = await repo.load();

    expect(config.selectedTextProvider).toBe('gemini-text');
    expect(config.selectedImageProvider).toBe('gemini-image');
  });

  it('preserves existing new keys over legacy fallback', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        selectedProvider: 'gemini-text',
        selectedTextProvider: 'kimi-2.7-code',
        selectedImageProvider: 'chatgpt-image',
        providers: { 'chatgpt-image': { baseUrl: 'http://localhost' } }
      })
    );

    const repo = new LocalStorageConfigRepository();
    const config = await repo.load();

    expect(config.selectedTextProvider).toBe('kimi-2.7-code');
    expect(config.selectedImageProvider).toBe('chatgpt-image');
    expect(config.providers['chatgpt-image']).toEqual({ baseUrl: 'http://localhost' });
  });

  it('round-trips config through save and load', async () => {
    const repo = new LocalStorageConfigRepository();
    const config: AiConfig = {
      selectedTextProvider: 'minimax',
      selectedImageProvider: 'gemini-image',
      providers: {
        'minimax': { model: 'minimax-001' }
      }
    };

    await repo.save(config);
    const loaded = await repo.load();

    expect(loaded).toEqual(config);
  });
});
