import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import ProductLaunchPanel from './ProductLaunch';
import { AppContainer } from '@/infrastructure/container';
import { GeminiTextProvider } from '@/infrastructure/ai/providers/GeminiTextProvider';
import { GeminiImageProvider } from '@/infrastructure/ai-image/providers/GeminiImageProvider';
import { Analysis, ProductLaunch, LaunchStage } from '@/types';

vi.mock('@/db', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/db')>();
  return {
    ...original,
    saveLaunch: vi.fn().mockResolvedValue(undefined),
    getLaunches: vi.fn().mockResolvedValue([]),
    deleteLaunch: vi.fn().mockResolvedValue(undefined),
    getNextLaunchId: vi.fn().mockResolvedValue(1)
  };
});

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

function makeLaunch(overrides: Partial<ProductLaunch> = {}): ProductLaunch {
  const stages: LaunchStage[] = [
    {
      id: 'stage-mercado',
      type: 'mercado',
      name: 'Estudio de Mercado',
      order: 0,
      items: [],
      completed: false
    },
    {
      id: 'stage-naming',
      type: 'naming',
      name: 'Naming & Promesa',
      order: 1,
      items: [],
      completed: false
    },
    {
      id: 'stage-assets',
      type: 'assets',
      name: 'Assets Creativos',
      order: 2,
      items: [],
      completed: false
    },
    {
      id: 'stage-covers',
      type: 'covers',
      name: 'Covers',
      order: 3,
      items: [],
      completed: false
    },
    {
      id: 'stage-landing',
      type: 'landing',
      name: 'Landing Page',
      order: 4,
      items: [],
      completed: false
    }
  ];

  return {
    id: 1,
    productName: 'LáserTrack',
    analysisId: 1,
    store: 'Mi Tienda',
    campaignName: 'Campaña Test',
    adAccount: '',
    assignee: 'Juan',
    startDate: '2026-06-28',
    status: 'en_desarrollo',
    stages,
    totalCost: 0,
    country: 'Colombia',
    stockVerified: false,
    supplierConfirmed: false,
    log: [],
    ...overrides
  };
}

function createLaunchWithNamingItems(): ProductLaunch {
  const launch = makeLaunch();
  const namingStage = launch.stages.find(s => s.type === 'naming')!;
  namingStage.items = [
    {
      id: 'n1',
      description: 'LaserTrack Pro™ - Cose recto sin esfuerzo en cualquier máquina',
      completed: false,
      source: 'ai'
    },
    {
      id: 'n2',
      description: 'SewGuide™ - Líneas perfectas desde la primera costura',
      completed: false,
      source: 'ai'
    }
  ];
  return launch;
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

  it('renders naming options and accepts the selected name/promise', async () => {
    const launch = createLaunchWithNamingItems();
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);

    fireEvent.click(screen.getByText('LáserTrack'));

    await waitFor(() => {
      expect(screen.getByText('Naming & Promesa')).toBeTruthy();
    }, { timeout: 2000 });

    expect(screen.getByLabelText(/LaserTrack Pro™/)).toBeTruthy();
    expect(screen.getByLabelText(/SewGuide™/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Aceptar' }));

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls[0][0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    expect(updated.chosenName).toBe('LaserTrack Pro™');
    expect(updated.chosenPromise).toBe('Cose recto sin esfuerzo en cualquier máquina');
    expect(updated.stages.find(s => s.type === 'naming')?.completed).toBe(true);
  });
});
