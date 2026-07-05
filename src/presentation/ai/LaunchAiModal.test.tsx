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
      {
        id: 'stage-copy',
        type: 'copy',
        name: 'Ad Copy',
        order: 3,
        completed: false,
        items: [
          {
            id: 'copy-1',
            description: 'Beneficio Específico',
            completed: false,
            source: 'ai',
            aiContent: '### 📝 Copy - Beneficio Específico\n\n**Meta:** Meta copy de prueba.\n\n**TikTok:** TikTok copy de prueba.',
            metaCopy: 'Meta copy de prueba.',
            tiktokCopy: 'TikTok copy de prueba.',
          },
        ],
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
      assets: `### 🎬 Ángulo de Beneficio Específico\n\n## Scene\nEscena de prueba.\n\n## Sample Context\nContexto de prueba.\n\n## Guión\nGuión de prueba.`,
      copy: '',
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

  it('renders the sidebar with Mercado first, then Naming, Assets, Copy, Covers, Landing', () => {
    render(<LaunchAiModal {...baseProps} />);

    const labels = screen.getAllByText(/Mercado|Naming|Assets|Copy|Covers|Landing/);
    expect(labels[0]?.textContent).toBe('Mercado');
    expect(labels[1]?.textContent).toBe('Naming');
    expect(labels[2]?.textContent).toBe('Assets');
    expect(labels[3]?.textContent).toBe('Copy');
    expect(labels[4]?.textContent).toBe('Covers');
    expect(labels[5]?.textContent).toBe('Landing');
  });

  it('renders the market-study content when Mercado is selected', () => {
    render(<LaunchAiModal {...baseProps} initialStage="mercado" />);

    expect(screen.getByText('Estudio de Mercado')).toBeTruthy();
    expect(screen.getByText(/Test avatar/)).toBeTruthy();
  });

  it('renders the market-study content from stage items when aiResults is empty', () => {
    const launch: ProductLaunch = {
      ...createMockLaunch(),
      aiResults: { naming: '', mercado: '', assets: '', copy: '', covers: '', landing: '' },
      stages: [
        {
          id: 'stage-mercado',
          type: 'mercado',
          name: 'Estudio de Mercado',
          order: 0,
          completed: true,
          items: [
            {
              id: 'mercado-1',
              description: 'Reporte de mercado',
              completed: true,
              source: 'ai',
              aiContent: '## BUYER PERSONA\n**Avatar:** Test avatar desde item',
            },
          ],
        },
      ],
    };

    render(<LaunchAiModal {...baseProps} launch={launch} initialStage="mercado" />);

    expect(screen.getByText('Estudio de Mercado')).toBeTruthy();
    expect(screen.getByText(/Test avatar desde item/)).toBeTruthy();
  });

  it('expands Assets dropdown and renders the raw content of the selected angle', () => {
    render(<LaunchAiModal {...baseProps} initialStage="naming" />);

    fireEvent.click(screen.getByText('Assets'));

    const child = screen.getByText(/Ángulo de Beneficio Específico/);
    expect(child).toBeTruthy();

    fireEvent.click(child);

    expect(screen.getByText(/## Scene/)).toBeTruthy();
    expect(screen.getByText(/Escena de prueba\./)).toBeTruthy();
    expect(screen.getByText(/## Guión/)).toBeTruthy();
    expect(screen.getByText(/Guión de prueba\./)).toBeTruthy();
  });

  it('does not render a redundant selected-item heading in the detail panel', () => {
    const launch: ProductLaunch = {
      ...createMockLaunch(),
      aiResults: {
        naming: '',
        mercado: '',
        assets: '',
        copy: '',
        covers: '### 🖼️ Cover - Beneficio Específico\n\n**Titular sugerido:** Headline',
        landing: '### 🎯 Hero\n\nCopy de landing',
      },
      stages: [
        {
          id: 'stage-covers',
          type: 'covers',
          name: 'Covers',
          order: 4,
          completed: false,
          items: [
            {
              id: 'cover-1',
              description: 'Beneficio Específico',
              completed: false,
              source: 'ai',
              aiContent: '### 🖼️ Cover - Beneficio Específico\n\n**Titular sugerido:** Headline',
            },
          ],
        },
        {
          id: 'stage-landing',
          type: 'landing',
          name: 'Landing Page',
          order: 5,
          completed: false,
          items: [
            {
              id: 'landing-1',
              description: 'Hero',
              completed: false,
              source: 'ai',
              aiContent: '### 🎯 Hero\n\nCopy de landing',
            },
          ],
        },
      ],
    };

    render(<LaunchAiModal {...baseProps} launch={launch} initialStage="naming" />);

    fireEvent.click(screen.getByText('Covers'));
    fireEvent.click(screen.getByText(/Beneficio Específico/));

    expect(screen.queryByRole('heading', { name: /Beneficio Específico/ })).toBeNull();
    expect(screen.getByText(/Headline/)).toBeTruthy();

    fireEvent.click(screen.getByText('Landing'));
    fireEvent.click(screen.getByText(/Hero/));

    expect(screen.queryByRole('heading', { name: /Hero/ })).toBeNull();
    expect(screen.getByText(/Copy de landing/)).toBeTruthy();
  });

  it('expands Copy dropdown and renders the raw aiContent of the selected angle', () => {
    render(<LaunchAiModal {...baseProps} initialStage="naming" />);

    fireEvent.click(screen.getByText('Copy'));

    const child = screen.getByText(/Beneficio Específico/);
    expect(child).toBeTruthy();

    fireEvent.click(child);

    expect(screen.getByText(/Meta copy de prueba\./)).toBeTruthy();
    expect(screen.getByText(/TikTok copy de prueba\./)).toBeTruthy();
  });

  it('selects the first copy angle when initialStage is copy', () => {
    render(<LaunchAiModal {...baseProps} initialStage="copy" />);

    expect(screen.getByText(/Meta copy de prueba\./)).toBeTruthy();
    expect(screen.getByText(/TikTok copy de prueba\./)).toBeTruthy();
  });
});
