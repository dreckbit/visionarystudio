import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { LaunchAiModal } from './LaunchAiModal';
import { ProductLaunch } from '@/types';

function createMockLaunch(): ProductLaunch {
  return {
    id: 1,
    productName: 'Test Product',
    analysisId: 1,
    store: 'Test Store',
    campaignName: 'Test Campaign',
    adAccount: 'Test Account',
    assignee: 'Test Assignee',
    startDate: '2024-01-01',
    status: 'en_desarrollo',
    stages: [
      {
        id: 'stage-assets',
        type: 'assets',
        name: 'Assets Creativos',
        order: 2,
        completed: false,
        items: [],
      },
    ],
    totalCost: 0,
    country: 'Argentina',
    stockVerified: true,
    supplierConfirmed: true,
    log: [],
    aiResults: {
      naming: '',
      mercado: '## BUYER PERSONA\n**Avatar:** Test avatar',
      assets: `### \uD83C\uDFAC \u00c1ngulo de Beneficio Espec\u00edfico\n\n## Scene\nEscena de prueba.\n\n## Sample Context\nContexto de prueba.\n\n## Gui\u00f3n\nGui\u00f3n de prueba.`,
      covers: '',
      landing: '',
    },
    chosenName: 'Nombre Elegido',
    chosenPromise: 'Promesa Elegida',
  };
}

describe('LaunchAiModal', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const baseProps = {
    launch: createMockLaunch(),
    initialStage: 'mercado' as const,
    onSave: vi.fn(),
    onRegenerate: vi.fn().mockResolvedValue(''),
    onClose: vi.fn(),
  };

  it('renders the sidebar with all five top-level labels', () => {
    render(<LaunchAiModal {...baseProps} />);

    expect(screen.getByText('Naming')).toBeTruthy();
    expect(screen.getByText('Mercado')).toBeTruthy();
    expect(screen.getByText('Assets')).toBeTruthy();
    expect(screen.getByText('Covers')).toBeTruthy();
    expect(screen.getByText('Landing')).toBeTruthy();
  });

  it('renders the market-study content when Mercado is selected', () => {
    render(<LaunchAiModal {...baseProps} initialStage="mercado" />);

    expect(screen.getByText('Estudio de Mercado')).toBeTruthy();
    expect(screen.getByText(/Test avatar/)).toBeTruthy();
  });

  it('expands Assets dropdown and renders scene/script when a child is clicked', () => {
    render(<LaunchAiModal {...baseProps} initialStage="naming" />);

    fireEvent.click(screen.getByText('Assets'));

    const child = screen.getByText(/\u00c1ngulo de Beneficio Espec\u00edfico/);
    expect(child).toBeTruthy();

    fireEvent.click(child);

    expect(screen.getByText('Scene')).toBeTruthy();
    expect(screen.getByText('Escena de prueba.')).toBeTruthy();

    fireEvent.click(screen.getByText('Gui\u00f3n'));
    expect(screen.getByText('Gui\u00f3n de prueba.')).toBeTruthy();
  });
});
