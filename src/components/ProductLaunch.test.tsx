import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import ProductLaunchPanel from './ProductLaunch';
import { Analysis, ProductLaunch, LaunchStage } from '@/types';

vi.mock('@/db', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/db')>();
  return {
    ...original,
    saveLaunch: vi.fn().mockResolvedValue(undefined),
    getLaunches: vi.fn().mockResolvedValue([]),
    deleteLaunch: vi.fn().mockResolvedValue(undefined)
  };
});

function makeLaunch(overrides: Partial<ProductLaunch> = {}): ProductLaunch {
  const stages: LaunchStage[] = [
    {
      id: 'stage-mercado',
      type: 'mercado',
      name: 'Estudio de Mercado',
      order: 0,
      items: [{ id: 'm1', description: 'Estudio de Mercado', completed: false }],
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
      items: [
        { id: 'a1', description: 'Ángulo de Beneficio Específico', completed: false }
      ],
      completed: false
    },
    {
      id: 'stage-copy',
      type: 'copy',
      name: 'Ad Copy',
      order: 3,
      items: [
        { id: 'cp1', description: 'Beneficio Específico', completed: false }
      ],
      completed: false
    },
    {
      id: 'stage-covers',
      type: 'covers',
      name: 'Covers',
      order: 4,
      items: [
        { id: 'c1', description: 'Cover - Beneficio Específico', completed: false }
      ],
      completed: false
    },
    {
      id: 'stage-landing',
      type: 'landing',
      name: 'Landing Page',
      order: 5,
      items: [
        { id: 'l1', description: 'Above the fold', completed: false }
      ],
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

function launchWithAcceptedNaming(): ProductLaunch {
  const launch = makeLaunch({ chosenName: 'LaserTrack Pro', chosenPromise: 'Cose recto sin esfuerzo' });
  const namingStage = launch.stages.find(s => s.type === 'naming')!;
  namingStage.completed = true;
  namingStage.items = [
    { id: 'n1', description: 'LaserTrack Pro - Cose recto sin esfuerzo', completed: true }
  ];
  return launch;
}

describe('ProductLaunchPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const baseProps = {
    adAccounts: [] as string[],
    analyses: [{ id: 1, productName: 'LáserTrack' } as Analysis],
    onAddAdAccount: vi.fn(),
    onRemoveAdAccount: vi.fn(),
    launches: [] as ProductLaunch[],
    loading: false,
    onLaunchesChange: vi.fn()
  };

  it('renders the launch panel and empty state', () => {
    render(<ProductLaunchPanel {...baseProps} />);
    expect(screen.getByPlaceholderText('Buscar productName en desarrollo...')).toBeTruthy();
    expect(screen.getByText(/No hay productNames en desarrollo/i)).toBeTruthy();
  });

  it('renders the checklist/cards for an expanded launch', async () => {
    const launch = makeLaunch();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    await waitFor(() => {
      expect(screen.getByTestId('stage-mercado')).toBeTruthy();
      expect(screen.getByTestId('stage-naming')).toBeTruthy();
      expect(screen.getByTestId('stage-assets')).toBeTruthy();
      expect(screen.getByTestId('stage-copy')).toBeTruthy();
      expect(screen.getByTestId('stage-covers')).toBeTruthy();
      expect(screen.getByTestId('stage-landing')).toBeTruthy();
    });
  });

  it('does not render AI provider selectors', () => {
    render(<ProductLaunchPanel {...baseProps} />);
    expect(screen.queryByRole('button', { name: 'IA Texto' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'IA Imágenes' })).toBeNull();
  });

  it('does not render AI generate buttons on the card header', async () => {
    const launch = makeLaunch();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);
    fireEvent.click(screen.getByText('LáserTrack'));

    await waitFor(() => {
      expect(screen.getByTestId('stage-mercado')).toBeTruthy();
    });

    expect(screen.queryByRole('button', { name: 'Resultados IA' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Generar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Regenerar' })).toBeNull();
  });

  it('updates manual naming inputs and accepts the chosen name/promise', async () => {
    const launch = makeLaunch();
    launch.stages.find(s => s.type === 'mercado')!.completed = true;
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);

    fireEvent.click(screen.getByText('LáserTrack'));
    await waitFor(() => expect(screen.getByTestId('stage-naming')).toBeTruthy());

    const nameInput = screen.getByLabelText('Nombre elegido');
    const promiseInput = screen.getByLabelText('Promesa del producto');

    fireEvent.change(nameInput, { target: { value: 'LaserTrack Pro' } });
    fireEvent.change(promiseInput, { target: { value: 'Cose recto sin esfuerzo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aceptar' }));

    await waitFor(() => expect(onLaunchesChange).toHaveBeenCalled());

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    expect(updated.chosenName).toBe('LaserTrack Pro');
    expect(updated.chosenPromise).toBe('Cose recto sin esfuerzo');
    expect(updated.stages.find(s => s.type === 'naming')?.completed).toBe(true);
  });

  it('toggles an item and marks the stage as completed when all items are done', async () => {
    const launch = makeLaunch();
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);

    fireEvent.click(screen.getByText('LáserTrack'));
    const mercadoSection = await screen.findByTestId('stage-mercado');
    const checkbox = within(mercadoSection).getByRole('button', { name: 'Marcar como completado' });
    fireEvent.click(checkbox);

    await waitFor(() => expect(onLaunchesChange).toHaveBeenCalled());

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const mercadoStage = updated.stages.find(s => s.type === 'mercado')!;
    expect(mercadoStage.completed).toBe(true);
    expect(mercadoStage.items[0]?.completed).toBe(true);
  });

  it('updates an item field and persists the change', async () => {
    const launch = launchWithAcceptedNaming();
    launch.stages.find(s => s.type === 'mercado')!.completed = true;
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);

    fireEvent.click(screen.getByText('LáserTrack'));
    const assetsSection = await screen.findByTestId('stage-assets');
    const row = within(assetsSection).getByText('Ángulo de Beneficio Específico').closest('div[class*="cursor-pointer"]')! as HTMLElement;
    fireEvent.click(row);

    const sceneTextarea = await within(assetsSection).findByLabelText('Scene');
    fireEvent.change(sceneTextarea, { target: { value: 'Nueva descripción de scene' } });

    await waitFor(() => expect(onLaunchesChange).toHaveBeenCalled());

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const assetItem = updated.stages.find(s => s.type === 'assets')!.items.find(i => i.description === 'Ángulo de Beneficio Específico')!;
    expect(assetItem.scene).toBe('Nueva descripción de scene');
  });

  it('adds a new item to a stage', async () => {
    const launch = launchWithAcceptedNaming();
    launch.stages.find(s => s.type === 'mercado')!.completed = true;
    launch.stages.find(s => s.type === 'assets')!.completed = true;
    launch.stages.find(s => s.type === 'copy')!.items = [];
    const onLaunchesChange = vi.fn();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} onLaunchesChange={onLaunchesChange} />);

    fireEvent.click(screen.getByText('LáserTrack'));
    const copySection = await screen.findByTestId('stage-copy');
    fireEvent.click(within(copySection).getByRole('button', { name: 'Agregar item' }));

    await waitFor(() => expect(onLaunchesChange).toHaveBeenCalled());

    const updatedLaunches = onLaunchesChange.mock.calls.at(-1)[0] as ProductLaunch[];
    const updated = updatedLaunches.find(l => l.id === launch.id)!;
    const copyStage = updated.stages.find(s => s.type === 'copy')!;
    expect(copyStage.items).toHaveLength(1);
    expect(copyStage.items[0]?.description).toBe('');
  });

  it('respects the order-based stage blocking rule', async () => {
    const launch = makeLaunch();
    render(<ProductLaunchPanel {...baseProps} launches={[launch]} />);

    fireEvent.click(screen.getByText('LáserTrack'));
    const assetsSection = await screen.findByTestId('stage-assets');
    const checkbox = within(assetsSection).getByRole('button', { name: 'Completa la etapa anterior primero' });
    expect((checkbox as HTMLButtonElement).disabled).toBe(true);
  });

  it('filters launches by search term', async () => {
    const launches = [makeLaunch({ id: 1, productName: 'LáserTrack' }), makeLaunch({ id: 2, productName: 'Otro Producto' })];
    render(<ProductLaunchPanel {...baseProps} launches={launches} />);

    expect(screen.getByText('LáserTrack')).toBeTruthy();
    expect(screen.getByText('Otro Producto')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('Buscar productName en desarrollo...'), { target: { value: 'otro' } });

    await waitFor(() => {
      expect(screen.queryByText('LáserTrack')).toBeNull();
      expect(screen.getByText('Otro Producto')).toBeTruthy();
    });
  });

  it('allows managing ad accounts from the inline config panel', async () => {
    const onAddAdAccount = vi.fn();
    const onRemoveAdAccount = vi.fn();
    render(<ProductLaunchPanel {...baseProps} adAccounts={['Cuenta A']} onAddAdAccount={onAddAdAccount} onRemoveAdAccount={onRemoveAdAccount} />);

    fireEvent.click(screen.getByTitle('Gestionar cuentas publicitarias'));
    await waitFor(() => expect(screen.getByText('Cuentas Publicitarias')).toBeTruthy());

    const input = screen.getByPlaceholderText('Nombre de la cuenta...');
    fireEvent.change(input, { target: { value: 'Cuenta Nueva' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));

    await waitFor(() => expect(onAddAdAccount).toHaveBeenCalledWith('Cuenta Nueva'));
  });
});
