import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import ProductLaunchPanel from './ProductLaunch';
import { AppContainer } from '@/infrastructure/container';
import { GeminiTextProvider } from '@/infrastructure/ai/providers/GeminiTextProvider';
import { GeminiImageProvider } from '@/infrastructure/ai-image/providers/GeminiImageProvider';
import { Analysis } from '@/types';

function createMockContainer(): AppContainer & {
  configRepository: { load: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn> };
} {
  return {
    configRepository: {
      load: vi.fn().mockResolvedValue({
        selectedTextProvider: 'gemini-text',
        selectedImageProvider: 'gemini-image',
        providers: {}
      }),
      save: vi.fn().mockResolvedValue(undefined)
    },
    createProvider: vi.fn().mockResolvedValue(new GeminiTextProvider()),
    createImageProvider: vi.fn().mockResolvedValue(new GeminiImageProvider()),
    createGenerationService: vi.fn(),
    createImageGenerationService: vi.fn()
  } as unknown as AppContainer & {
    configRepository: { load: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn> };
  };
}

describe('ProductLaunchPanel provider selectors', () => {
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
    cleanup();
  });

  const baseProps = {
    adAccounts: [] as string[],
    analyses: [] as Analysis[],
    aiContainer: createMockContainer(),
    onAddAdAccount: vi.fn(),
    onRemoveAdAccount: vi.fn(),
    launches: [],
    loading: false,
    onLaunchesChange: vi.fn()
  };

  it('renders text and image provider selectors in the top card', async () => {
    render(<ProductLaunchPanel {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'IA Texto' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'IA Imágenes' })).toBeTruthy();
    });
  });

  it('marks disabled providers in the text selector', async () => {
    render(<ProductLaunchPanel {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'IA Texto' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'IA Texto' }));

    const disabledOption = screen.getByText('Kimi 2.7 Code').closest('button');
    expect(disabledOption?.hasAttribute('disabled')).toBe(true);
  });

  it('saves config and recreates services when text provider changes', async () => {
    render(<ProductLaunchPanel {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'IA Texto' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'IA Texto' }));
    fireEvent.click(screen.getAllByText('Gemini')[1]);

    await waitFor(() => {
      expect(baseProps.aiContainer.configRepository.save).toHaveBeenCalled();
    });

    expect(baseProps.aiContainer.createProvider).toHaveBeenCalled();
    expect(baseProps.aiContainer.createImageProvider).toHaveBeenCalled();
  });
});
