import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import ProductLaunchPanel from './ProductLaunch';
import { AppContainer } from '@/infrastructure/container';
import { GeminiTextProvider } from '@/infrastructure/ai/providers/GeminiTextProvider';
import { GeminiImageProvider } from '@/infrastructure/ai-image/providers/GeminiImageProvider';
import { Analysis, ProductLaunch, LaunchStage, LaunchStageItem, NamingOption, GeneratedCoverSpec } from '@/types';
import { AiValidationError } from '@/domain/ai/errors/AiError';

import { LaunchAiService } from '@/application/ai/LaunchAiService';

vi.mock('@/application/ai/LaunchAiService', () => ({
  LaunchAiService: vi.fn()
}));

let mockGenerateMarketStudy: ReturnType<typeof vi.fn>;
let mockGenerateNaming: ReturnType<typeof vi.fn>;
let mockGenerateAssets: ReturnType<typeof vi.fn>;
let mockGenerateCopy: ReturnType<typeof vi.fn>;
let mockGenerateLanding: ReturnType<typeof vi.fn>;
let mockGenerateCovers: ReturnType<typeof vi.fn>;
let mockGenerateStage: ReturnType<typeof vi.fn>;
let mockGenerateStageItem: ReturnType<typeof vi.fn>;
let mockGenerateAll: ReturnType<typeof vi.fn>;
let mockGenerateStudio: ReturnType<typeof vi.fn>;
let mockRegeneratePiece: ReturnType<typeof vi.fn>;

let mockGenerateVisualIdentity: ReturnType<typeof vi.fn>;

function resetAiMocks() {
  mockGenerateMarketStudy = vi.fn();
  mockGenerateNaming = vi.fn();
  mockGenerateAssets = vi.fn();
  mockGenerateCopy = vi.fn();
  mockGenerateLanding = vi.fn();
  mockGenerateCovers = vi.fn();
  mockGenerateStage = vi.fn();
  mockGenerateStageItem = vi.fn();
  mockGenerateAll = vi.fn();
  mockGenerateStudio = vi.fn();
  mockRegeneratePiece = vi.fn();
  mockGenerateVisualIdentity = vi.fn();
  vi.mocked(LaunchAiService).mockImplementation(
    class MockLaunchAiService {
      generateMarketStudy = mockGenerateMarketStudy;
      generateNaming = mockGenerateNaming;
      generateAssets = mockGenerateAssets;
      generateCopy = mockGenerateCopy;
      generateLanding = mockGenerateLanding;
      generateCovers = mockGenerateCovers;
      generateVisualIdentity = mockGenerateVisualIdentity;
      generateStage = mockGenerateStage;
      generateStageItem = mockGenerateStageItem;
      generateAll = mockGenerateAll;
      generateStudio = mockGenerateStudio;
      regeneratePiece = mockRegeneratePiece;
    } as unknown as new (provider: unknown) => LaunchAiService
  );
}

function expectDisabled(element: HTMLElement, disabled: boolean) {
  const button = element as HTMLButtonElement;
  expect(button.disabled).toBe(disabled);
}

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
      id: 'stage-copy',
      type: 'copy',
      name: 'Ad Copy',
      order: 3,
      items: [],
      completed: false
    },
    {
      id: 'stage-covers',
      type: 'covers',
      name: 'Covers',
      order: 4,
      items: [],
      completed: false
    },
    {
      id: 'stage-landing',
      type: 'landing',
      name: 'Landing Page',
      order: 5,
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

function fiveNamingOptions(): NamingOption[] {
  return [
    { name: 'LaserTrack Pro', promise: 'Cose recto sin esfuerzo', rationale: 'r1' },
    { name: 'SewGuide', promise: 'Líneas perfectas desde la primera costura', rationale: 'r2' },
    { name: 'StitchMaster', promise: 'Costura precisa en cada paso', rationale: 'r3' },
    { name: 'NeedlePro', promise: 'Domina cada puntada', rationale: 'r4' },
    { name: 'ThreadHero', promise: 'Héroe del hilo', rationale: 'r5' }
  ];
}

function launchWithCompletedMarketStudy(): ProductLaunch {
  const launch = makeLaunch({
    marketInsight: {
      painPoint: 'Dolor de espalda al coser',
      dreamOutcome: 'Coser sin esfuerzo',
      buyerAvatar: 'Madre toder',
      marketAngle: 'Vende confort'
    }
  });
  launch.stages.find(s => s.type === 'mercado')!.completed = true;
  return launch;
}

function launchWithAcceptedNaming(): ProductLaunch {
  const launch = launchWithCompletedMarketStudy();
  launch.chosenName = 'LaserTrack Pro';
  launch.chosenPromise = 'Cose recto sin esfuerzo';
  const namingStage = launch.stages.find(s => s.type === 'naming')!;
  namingStage.completed = true;
  namingStage.items = [
    { id: 'n1', description: 'LaserTrack Pro - Cose recto sin esfuerzo', completed: true, source: 'ai' }
  ];
  return launch;
}

function launchWithCompletedAssets(): ProductLaunch {
  const launch = launchWithAcceptedNaming();
  const assetsStage = launch.stages.find(s => s.type === 'assets')!;
  assetsStage.completed = true;
  assetsStage.items = [
    { id: 'a1', description: 'Ángulo de Beneficio Específico', completed: true, source: 'ai', scene: 'scene', script: 'script' }
  ];
  return launch;
}

function launchWithCompletedCopy(): ProductLaunch {
  const launch = launchWithCompletedAssets();
  const copyStage = launch.stages.find(s => s.type === 'copy')!;
  copyStage.completed = true;
  copyStage.items = [
    { id: 'cp1', description: 'Beneficio Específico', completed: true, source: 'ai', metaCopy: 'meta 1', tiktokCopy: 'tiktok 1' },
    { id: 'cp2', description: 'Emocional', completed: true, source: 'ai', metaCopy: 'meta 2', tiktokCopy: 'tiktok 2' }
  ];
  return launch;
}

function launchWithCompletedCovers(): ProductLaunch {
  const launch = launchWithCompletedCopy();
  const coversStage = launch.stages.find(s => s.type === 'covers')!;
  coversStage.completed = true;
  coversStage.items = [
    { id: 'c1', description: 'Beneficio Específico', completed: true, source: 'ai', aiContent: 'cover copy' }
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
    vi.clearAllMocks();
    resetAiMocks();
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

describe('ProductLaunchPanel four-stage pipeline', () => {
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
    vi.clearAllMocks();
    resetAiMocks();
    window.confirm = vi.fn(() => true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  const baseProps = {
    adAccounts: [] as string[],
    analyses: [{ id: 1, productName: 'LáserTrack' } as Analysis],
    aiContainer: createMockContainer(),
    onAddAdAccount: vi.fn(),
    onRemoveAdAccount: vi.fn(),
    launches: [] as ProductLaunch[],
    loading: false,
    onLaunchesChange: vi.fn()
  };

  it('generates market study, persists marketInsight and completes the stage', async () => {
    const launch = makeLaunch();
    const onLaunchesChange = vi.fn();
    const insight = {
      painPoint: 'Dolor de espalda al coser',
      dreamOutcome: 'Coser sin esfuerzo',
      buyerAvatar: 'Madre toder',
      marketAngle: 'Vende confort'
    };
    mockGenerateMarketStudy.mockResolvedValue({ content: 'reporte crudo', insight });

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const mercadoSection = await screen.findByTestId('stage-mercado');
    const generateBtn = within(mercadoSection).getByRole('button', { name: 'Generar' });
    expectDisabled(generateBtn, false);
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(mockGenerateMarketStudy).toHaveBeenCalledWith(
        expect.objectContaining({ id: launch.id }),
        expect.objectContaining({ id: 1 }),
        expect.any(Function)
      );
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    expect(updated.marketInsight).toEqual(insight);
    expect(updated.aiResults?.mercado).toContain('### 🕵️‍♂️ REPORTE DE INTELIGENCIA DE MERCADO');
    expect(updated.aiResults?.mercado).toContain('**Producto:** LáserTrack');
    expect(updated.aiResults?.mercado).toContain(insight.marketAngle!);
    expect(updated.stages.find(s => s.type === 'mercado')?.completed).toBe(true);
  });

  it('keeps naming disabled until market study is completed', async () => {
    const launch = makeLaunch();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const namingSection = await screen.findByTestId('stage-naming');
    expectDisabled(within(namingSection).getByRole('button', { name: /Generar Naming con IA/ }), true);

    const mercadoSection = screen.getByTestId('stage-mercado');
    expectDisabled(within(mercadoSection).getByRole('button', { name: 'Generar' }), false);
  });

  it('generates naming options and pauses the stage until the user accepts', async () => {
    const launch = launchWithCompletedMarketStudy();
    const onLaunchesChange = vi.fn();
    mockGenerateNaming.mockResolvedValue(fiveNamingOptions());

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const namingSection = await screen.findByTestId('stage-naming');
    const generateBtn = within(namingSection).getByRole('button', { name: /Generar Naming con IA/ });
    expectDisabled(generateBtn, false);
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(mockGenerateNaming).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const namingStage = updated.stages.find(s => s.type === 'naming')!;
    expect(namingStage.items).toHaveLength(5);
    expect(namingStage.completed).toBe(false);
  });

  it('disables assets and landing generation until naming is accepted', async () => {
    const launch = launchWithCompletedMarketStudy();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const assetsSection = await screen.findByTestId('stage-assets');
    const landingSection = await screen.findByTestId('stage-landing');

    expectDisabled(within(assetsSection).getByRole('button', { name: 'Generar' }), true);
    expectDisabled(within(landingSection).getByRole('button', { name: 'Generar' }), true);
  });

  it('enables assets generation after naming is accepted', async () => {
    const launch = launchWithAcceptedNaming();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const assetsSection = await screen.findByTestId('stage-assets');
    expectDisabled(within(assetsSection).getByRole('button', { name: 'Generar' }), false);
  });

  it('generates visual identity automatically when naming is accepted', async () => {
    const launch = createLaunchWithNamingItems();
    launch.stages.find(s => s.type === 'mercado')!.completed = true;
    const onLaunchesChange = vi.fn();
    const visualIdentity = {
      palette: {
        primary: '#1E40AF',
        secondary: '#3B82F6',
        accent: '#F59E0B',
        text: '#111827',
      },
      typography: {
        display: 'Montserrat',
        body: 'Inter',
      },
      style: 'Premium minimalista',
      visualAvatar: 'Guía láser metálica sobre tela azul marino.',
    };
    mockGenerateVisualIdentity.mockResolvedValue(visualIdentity);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    await waitFor(() => {
      expect(screen.getByText('Naming & Promesa')).toBeTruthy();
    }, { timeout: 2000 });

    fireEvent.click(screen.getByRole('button', { name: 'Aceptar' }));

    await waitFor(() => {
      expect(mockGenerateVisualIdentity).toHaveBeenCalledWith(
        expect.objectContaining({ id: launch.id }),
        expect.objectContaining({ id: 1 }),
        expect.any(Function)
      );
    });

    await waitFor(() => {
      const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
      const updated = updatedLaunches.find(l => l.id === launch.id)!;
      expect(updated.visualIdentity).toEqual(visualIdentity);
      expect(updated.log.some(entry => entry.action === 'Identidad visual generada')).toBe(true);
    });
  });

  it('keeps landing generation disabled until covers is completed', async () => {
    const launch = launchWithAcceptedNaming();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const landingSection = await screen.findByTestId('stage-landing');
    expectDisabled(within(landingSection).getByRole('button', { name: 'Generar' }), true);
  });

  it('enables landing generation after covers is completed', async () => {
    const launch = launchWithCompletedCovers();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const landingSection = await screen.findByTestId('stage-landing');
    expectDisabled(within(landingSection).getByRole('button', { name: 'Generar' }), false);
  });

  it('generates assets and applies them to the assets stage', async () => {
    const launch = launchWithAcceptedNaming();
    const onLaunchesChange = vi.fn();
    const generatedAssets: LaunchStageItem[] = [
      { id: 'a1', description: 'Ángulo de Beneficio Específico', completed: false, source: 'ai', scene: 'scene 1', script: 'script 1' }
    ];
    mockGenerateAssets.mockResolvedValue(generatedAssets);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const assetsSection = await screen.findByTestId('stage-assets');
    fireEvent.click(within(assetsSection).getByRole('button', { name: 'Generar' }));

    await waitFor(() => {
      expect(mockGenerateAssets).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const assetsStage = updated.stages.find(s => s.type === 'assets')!;
    expect(assetsStage.items.some(i => i.scene === 'scene 1')).toBe(true);
  });

  it('generates landing and applies it to the landing stage', async () => {
    const launch = launchWithCompletedCovers();
    const onLaunchesChange = vi.fn();
    const generatedLanding: LaunchStageItem[] = [
      { id: 'l1', description: 'Above the fold', completed: false, source: 'ai', aiContent: 'copy 1' },
      { id: 'l2', description: 'Beneficios', completed: false, source: 'ai', aiContent: 'copy 2' }
    ];
    mockGenerateLanding.mockResolvedValue(generatedLanding);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const landingSection = await screen.findByTestId('stage-landing');
    fireEvent.click(within(landingSection).getByRole('button', { name: 'Generar' }));

    await waitFor(() => {
      expect(mockGenerateLanding).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const landingStage = updated.stages.find(s => s.type === 'landing')!;
    expect(landingStage.items).toHaveLength(2);
  });

  it('stores only the generated aiContent on each landing item', async () => {
    const launch = launchWithCompletedCovers();
    launch.stages.find(s => s.type === 'landing')!.items = [
      { id: 'l1', description: 'Above the fold', completed: false, source: 'ai', aiContent: 'stale concatenated content' },
      { id: 'l2', description: 'Beneficios', completed: false, source: 'ai', aiContent: 'stale concatenated content' }
    ];
    const onLaunchesChange = vi.fn();
    const generatedLanding: LaunchStageItem[] = [
      { id: 'l1', description: 'Above the fold', completed: false, source: 'ai', aiContent: 'copy above the fold' },
      { id: 'l2', description: 'Beneficios', completed: false, source: 'ai', aiContent: 'copy beneficios' }
    ];
    mockGenerateLanding.mockResolvedValue(generatedLanding);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const landingSection = await screen.findByTestId('stage-landing');
    fireEvent.click(within(landingSection).getByRole('button', { name: 'Generar' }));

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const landingStage = updated.stages.find(s => s.type === 'landing')!;
    const aboveTheFold = landingStage.items.find(i => i.description === 'Above the fold');
    const beneficios = landingStage.items.find(i => i.description === 'Beneficios');
    expect(aboveTheFold?.aiContent).toBe('copy above the fold');
    expect(beneficios?.aiContent).toBe('copy beneficios');
    expect(updated.aiResults?.landing).toContain('copy above the fold');
    expect(updated.aiResults?.landing).toContain('copy beneficios');
  });

  it('disables covers generation until assets is completed', async () => {
    const launch = launchWithAcceptedNaming();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const coversSection = await screen.findByTestId('stage-covers');
    expectDisabled(within(coversSection).getByRole('button', { name: 'Generar' }), true);
  });

  it('enables covers generation when assets is completed', async () => {
    const launch = launchWithCompletedCopy();

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const coversSection = await screen.findByTestId('stage-covers');
    expectDisabled(within(coversSection).getByRole('button', { name: 'Generar' }), false);
  });

  it('generates covers and applies bilingual prompts to the covers stage', async () => {
    const launch = launchWithCompletedCopy();

    const onLaunchesChange = vi.fn();
    const generatedCovers: GeneratedCoverSpec[] = [
      { angle: 'Beneficio Específico', trigger: 'dolor', composition: 'A', headline: 'Cose recto', imagePrompt: 'es 1', imagePromptEn: 'en 1' },
      { angle: 'Emocional', trigger: 'deseo', composition: 'B', headline: 'Sin esfuerzo', imagePrompt: 'es 2', imagePromptEn: 'en 2' },
      { angle: 'Comparación', trigger: 'comparar', composition: 'C', headline: 'Mejor que nunca', imagePrompt: 'es 3', imagePromptEn: 'en 3' },
      { angle: 'Validación', trigger: 'prueba', composition: 'D', headline: 'Clientes felices', imagePrompt: 'es 4', imagePromptEn: 'en 4' },
      { angle: 'Testimonio', trigger: 'confianza', composition: 'E', headline: 'Yo lo uso', imagePrompt: 'es 5', imagePromptEn: 'en 5' }
    ];
    mockGenerateCovers.mockResolvedValue(generatedCovers);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const coversSection = await screen.findByTestId('stage-covers');
    fireEvent.click(within(coversSection).getByRole('button', { name: 'Generar' }));

    await waitFor(() => {
      expect(mockGenerateCovers).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const coversStage = updated.stages.find(s => s.type === 'covers')!;
    expect(coversStage.items).toHaveLength(5);
    expect(coversStage.items[0]?.aiContent).toContain('(EN)');
    coversStage.items.forEach((item, idx) => {
      expect(item.imagePrompt).toBe(generatedCovers[idx]?.imagePrompt);
      expect(item.imagePromptEn).toBe(generatedCovers[idx]?.imagePromptEn);
    });
  });

  it('stores only the generated aiContent on each cover item', async () => {
    const launch = launchWithCompletedCopy();
    launch.stages.find(s => s.type === 'covers')!.items = [
      { id: 'c1', description: 'Beneficio Específico', completed: false, source: 'ai', aiContent: 'stale concatenated content' }
    ];

    const onLaunchesChange = vi.fn();
    const generatedCovers: GeneratedCoverSpec[] = [
      { angle: 'Beneficio Específico', trigger: 'dolor', composition: 'A', headline: 'Cose recto', imagePrompt: 'es prompt', imagePromptEn: 'en prompt' }
    ];
    mockGenerateCovers.mockResolvedValue(generatedCovers);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const coversSection = await screen.findByTestId('stage-covers');
    fireEvent.click(within(coversSection).getByRole('button', { name: 'Generar' }));

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const coversStage = updated.stages.find(s => s.type === 'covers')!;
    const coverItem = coversStage.items.find(i => i.description === 'Beneficio Específico');
    expect(coverItem?.aiContent).toContain('es prompt');
    expect(coverItem?.aiContent).toContain('en prompt');
    expect(coverItem?.aiContent).not.toContain('stale concatenated content');
    expect(coverItem?.imagePrompt).toBe('es prompt');
    expect(coverItem?.imagePromptEn).toBe('en prompt');
    expect(updated.aiResults?.covers).toContain('es prompt');
  });

  it('shows a toast when a pipeline stage fails validation', async () => {
    const launch = launchWithCompletedMarketStudy();
    const onShowToast = vi.fn();
    mockGenerateNaming.mockRejectedValue(new AiValidationError('El resultado de naming no es válido: promise demasiado larga.'));

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onShowToast={onShowToast} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const namingSection = await screen.findByTestId('stage-naming');
    fireEvent.click(within(namingSection).getByRole('button', { name: /Generar Naming con IA/ }));

    await waitFor(() => {
      expect(onShowToast).toHaveBeenCalledWith(
        'El resultado de naming no es válido: promise demasiado larga.',
        'error'
      );
    });
  });
});

describe('ProductLaunchPanel copy stage', () => {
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
    vi.clearAllMocks();
    resetAiMocks();
    window.confirm = vi.fn(() => true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  const baseProps = {
    adAccounts: [] as string[],
    analyses: [{ id: 1, productName: 'LáserTrack' } as Analysis],
    aiContainer: createMockContainer(),
    onAddAdAccount: vi.fn(),
    onRemoveAdAccount: vi.fn(),
    launches: [] as ProductLaunch[],
    loading: false,
    onLaunchesChange: vi.fn()
  };

  function launchWithDefaultCopyItems(): ProductLaunch {
    const launch = launchWithAcceptedNaming();
    const copyStage = launch.stages.find(s => s.type === 'copy')!;
    copyStage.items = [
      { id: 'cp1', description: 'Beneficio Específico', completed: false },
      { id: 'cp2', description: 'Emocional', completed: false },
      { id: 'cp3', description: 'Comparación', completed: false },
      { id: 'cp4', description: 'Validación', completed: false },
      { id: 'cp5', description: 'Testimonio', completed: false }
    ];
    return launch;
  }

  it('renders the copy stage between assets and covers', async () => {
    const launch = launchWithAcceptedNaming();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    expect(copySection).toBeTruthy();
    expect(within(copySection).getByText('Ad Copy')).toBeTruthy();

    const sections = screen.getAllByTestId(/stage-/);
    const order = sections.map(s => s.getAttribute('data-testid'));
    expect(order.indexOf('stage-copy')).toBeGreaterThan(order.indexOf('stage-assets'));
    expect(order.indexOf('stage-copy')).toBeLessThan(order.indexOf('stage-covers'));
  });

  it('disables copy generation until assets is completed', async () => {
    const launch = launchWithAcceptedNaming();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    expectDisabled(within(copySection).getByRole('button', { name: 'Generar' }), true);
  });

  it('enables copy generation when assets is completed', async () => {
    const launch = launchWithCompletedAssets();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    expectDisabled(within(copySection).getByRole('button', { name: 'Generar' }), false);
  });

  it('disables covers generation until copy is completed', async () => {
    const launch = launchWithCompletedAssets();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const coversSection = await screen.findByTestId('stage-covers');
    expectDisabled(within(coversSection).getByRole('button', { name: 'Generar' }), true);
  });

  it('expands a copy angle row and edits Meta copy', async () => {
    const launch = launchWithDefaultCopyItems();
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    const row = within(copySection).getByText('Beneficio Específico').closest('div[class*="cursor-pointer"]')! as HTMLElement;
    fireEvent.click(row);

    const metaTextarea = await within(copySection).findByLabelText('Meta copy');
    fireEvent.change(metaTextarea, { target: { value: 'Nuevo copy para Meta' } });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const copyItem = updated.stages.find(s => s.type === 'copy')!.items.find(i => i.description === 'Beneficio Específico')!;
    expect(copyItem.metaCopy).toBe('Nuevo copy para Meta');
  });

  it('expands a copy angle row and edits TikTok copy', async () => {
    const launch = launchWithDefaultCopyItems();
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    const row = within(copySection).getByText('Beneficio Específico').closest('div[class*="cursor-pointer"]')! as HTMLElement;
    fireEvent.click(row);

    const tiktokTextarea = await within(copySection).findByLabelText('TikTok copy');
    fireEvent.change(tiktokTextarea, { target: { value: 'Nuevo copy para TikTok' } });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const copyItem = updated.stages.find(s => s.type === 'copy')!.items.find(i => i.description === 'Beneficio Específico')!;
    expect(copyItem.tiktokCopy).toBe('Nuevo copy para TikTok');
  });

  it('shows a per-angle Generar button when copy is not blocked', async () => {
    const launch = launchWithCompletedAssets();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    const angleButtons = within(copySection).getAllByRole('button', { name: 'Generar' });
    expect(angleButtons.length).toBeGreaterThan(0);
  });

  it('generates copy for the whole stage and persists meta/tiktok/aiContent', async () => {
    const launch = launchWithCompletedAssets();
    const onLaunchesChange = vi.fn();
    const generatedCopy: LaunchStageItem[] = [
      { id: 'x1', description: 'Beneficio Específico', completed: false, source: 'ai', metaCopy: 'meta gen 1', tiktokCopy: 'tiktok gen 1', aiContent: 'raw 1' },
      { id: 'x2', description: 'Emocional', completed: false, source: 'ai', metaCopy: 'meta gen 2', tiktokCopy: 'tiktok gen 2', aiContent: 'raw 2' }
    ];
    mockGenerateCopy.mockResolvedValue(generatedCopy);

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    fireEvent.click(within(copySection).getByRole('button', { name: 'Generar' }));

    await waitFor(() => {
      expect(mockGenerateCopy).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const copyStage = updated.stages.find(s => s.type === 'copy')!;
    const item = copyStage.items.find(i => i.description === 'Beneficio Específico')!;
    expect(item.metaCopy).toBe('meta gen 1');
    expect(item.tiktokCopy).toBe('tiktok gen 1');
    expect(item.aiContent).toBe('raw 1');
  });

  it('generates copy for a single angle and overwrites that angle only', async () => {
    const launch = launchWithCompletedAssets();
    launch.stages.find(s => s.type === 'copy')!.items = [
      { id: 'cp1', description: 'Beneficio Específico', completed: false, metaCopy: 'old meta', tiktokCopy: 'old tiktok', aiContent: 'old raw' },
      { id: 'cp2', description: 'Emocional', completed: false, metaCopy: 'keep meta', tiktokCopy: 'keep tiktok', aiContent: 'keep raw' }
    ];
    const onLaunchesChange = vi.fn();
    mockGenerateStageItem.mockResolvedValue('### 📝 Copy - Beneficio Específico\n\n**Meta:** nuevo meta\n\n**TikTok:** nuevo tiktok');

    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    const firstRow = within(copySection).getByText('Beneficio Específico').closest('div[class*="cursor-pointer"]')! as HTMLElement;
    const generateButton = within(firstRow).getByRole('button', { name: 'Generar' });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(mockGenerateStageItem).toHaveBeenCalledWith('copy', expect.anything(), expect.objectContaining({ id: launch.id }), expect.anything(), expect.any(Function));
    });

    await waitFor(() => {
      expect(onLaunchesChange).toHaveBeenCalled();
    });

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const copyStage = updated.stages.find(s => s.type === 'copy')!;
    const specific = copyStage.items.find(i => i.description === 'Beneficio Específico')!;
    const emotional = copyStage.items.find(i => i.description === 'Emocional')!;

    expect(specific.metaCopy).toBe('nuevo meta');
    expect(specific.tiktokCopy).toBe('nuevo tiktok');
    expect(emotional.metaCopy).toBe('keep meta');
    expect(emotional.tiktokCopy).toBe('keep tiktok');
  });

  it('opens the AI results modal from the copy stage', async () => {
    const launch = launchWithCompletedCopy();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    const copySection = await screen.findByTestId('stage-copy');
    fireEvent.click(within(copySection).getByRole('button', { name: 'Ver resultado' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Resultados IA' })).toBeTruthy();
    });
  });
});
