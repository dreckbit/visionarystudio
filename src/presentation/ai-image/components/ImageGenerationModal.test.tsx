import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import ImageGenerationModal, { extractImagePrompt, MAX_IMAGE_PROMPT_LENGTH } from './ImageGenerationModal';
import { ImageGenerationService } from '../../../application/ai-image/ImageGenerationService';
import { AiImageProvider } from '../../../domain/ai-image/ports/AiImageProvider';

describe('ImageGenerationModal', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const mockProvider: AiImageProvider = {
    id: 'mock',
    name: 'Mock',
    generateImage: vi.fn(),
  };

  const baseProps = {
    isOpen: true,
    onClose: vi.fn(),
    mode: 'batch' as const,
    items: [
      { id: 'item-1', description: 'Cover principal', completed: false }
    ],
    stage: 'covers' as const,
    analysis: { referenceImages: ['data:image/png;base64,abcd'] as string[] },
    imageService: new ImageGenerationService(mockProvider),
    onConfirm: vi.fn()
  };

  it('does not render a provider selector or label', () => {
    render(
      <ImageGenerationModal {...baseProps} />
    );

    expect(screen.queryByText(/Provider/i)).toBeNull();
    expect(screen.queryByText(/Gemini/i)).toBeNull();
  });

  it('renders reference images, effort, aspect ratio, and prompt controls', () => {
    render(
      <ImageGenerationModal {...baseProps} />
    );

    expect(screen.getByText(/Imágenes de referencia/i)).toBeTruthy();
    expect(screen.getByText(/Esfuerzo/i)).toBeTruthy();
    expect(screen.getByText(/Aspect Ratio/i)).toBeTruthy();
    expect(screen.getByText(/Prompts que se enviarán/i)).toBeTruthy();
  });

  describe('extractImagePrompt', () => {
    it('supports the inline (EN): format used by the unified studio', () => {
      const content = `### 🖼️ Cover - Beneficio Específico

**Gatillo elegido:** contraste
**Estilo de composición:** A
**Titular sugerido:** Cose recto ya

**Prompt para generar la imagen:**
Primer plano de manos.

(EN): Close-up of hands guiding fabric.`;

      expect(extractImagePrompt(content)).toBe('Close-up of hands guiding fabric.');
    });

    it('supports the inline (ES): format', () => {
      const content = `### 🖼️ Cover - Beneficio Específico

**Prompt para generar la imagen:**
Primer plano de manos.

(ES): Primer plano de manos guiando tela.

(EN): Close-up of hands guiding fabric.`;

      expect(extractImagePrompt(content)).toBe('Close-up of hands guiding fabric.');
    });

    it('returns the EN prompt when bilingual ES/EN blocks are present', () => {
      const content = `### 🖼️ Cover - Beneficio Específico
**Prompt para generar la imagen (ES):**
Prompt en español.

**Prompt para generar la imagen (EN):**
English prompt for the image.`;

      expect(extractImagePrompt(content)).toBe('English prompt for the image.');
    });

    it('falls back to the legacy single prompt block when no EN block exists', () => {
      const content = `### 🖼️ Cover - Beneficio Específico
**Prompt para generar la imagen:**
Legacy prompt.`;

      expect(extractImagePrompt(content)).toBe('Legacy prompt.');
    });

    it('returns null when no prompt block is found', () => {
      expect(extractImagePrompt('No prompt here.')).toBeNull();
    });

    it('tolerates the EN) variant without opening parenthesis', () => {
      const content = `### 🖼️ Cover
**Prompt para generar la imagen EN):**
English prompt with EN).`;

      expect(extractImagePrompt(content)).toBe('English prompt with EN).');
    });

    it('tolerates the Prompt EN same-line format', () => {
      const content = `### 🖼️ Cover
**Prompt EN:** Same-line English prompt.`;

      expect(extractImagePrompt(content)).toBe('Same-line English prompt.');
    });

    it('falls back to the ES block when no EN block is present', () => {
      const content = `### 🖼️ Cover
**Prompt para generar la imagen (ES):**
Spanish fallback prompt.`;

      expect(extractImagePrompt(content)).toBe('Spanish fallback prompt.');
    });
  });

  it('prefers the typed imagePromptEn field over aiContent extraction', async () => {
    const itemWithTypedPrompt = {
      id: 'cover-typed',
      description: 'Cover principal',
      completed: false,
      aiContent: `### 🖼️ Cover - Beneficio Específico
**Prompt para generar la imagen (ES):**
Prompt en español.

**Prompt para generar la imagen (EN):**
English prompt from aiContent.`,
      imagePrompt: 'Spanish typed prompt',
      imagePromptEn: 'English typed prompt',
    };

    render(
      <ImageGenerationModal {...baseProps} items={[itemWithTypedPrompt]} />
    );

    const toggle = screen.getByText(/Ver prompt/i);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText(/English typed prompt/i)).toBeTruthy();
    });
    expect(screen.queryByText(/English prompt from aiContent/i)).toBeNull();
  });

  it('falls back to the typed imagePrompt field when imagePromptEn is missing', async () => {
    const itemWithEsOnly = {
      id: 'cover-es',
      description: 'Cover principal',
      completed: false,
      aiContent: 'legacy content',
      imagePrompt: 'Spanish typed prompt only',
    };

    render(
      <ImageGenerationModal {...baseProps} items={[itemWithEsOnly]} />
    );

    const toggle = screen.getByText(/Ver prompt/i);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText(/Spanish typed prompt only/i)).toBeTruthy();
    });
  });

  it('falls back to launch.aiResults when item has no prompt fields or aiContent', async () => {
    const launchWithAiResults = {
      aiResults: {
        naming: '',
        mercado: '',
        assets: '',
        covers: `### 🖼️ Cover - Comparación\n\n**Gatillo elegido:** contraste\n**Estilo de composición:** C\n**Titular sugerido:** Antes y ahora\n\n**Prompt para generar la imagen (ES):**\nPrompt en español.\n\n**Prompt para generar la imagen (EN):**\nEnglish prompt from aiResults.`,
        landing: '',
      },
    };

    const legacyItem = {
      id: 'cover-legacy',
      description: 'Cover - Comparación',
      completed: false,
    };

    render(
      <ImageGenerationModal {...baseProps} items={[legacyItem]} launch={launchWithAiResults as any} />
    );

    const toggle = screen.getByText(/Ver prompt/i);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText(/English prompt from aiResults/i)).toBeTruthy();
    });
  });

  it('reconstructs stage content from stage items when aiResults is missing', async () => {
    const launchWithStageItems = {
      stages: [
        {
          type: 'covers',
          items: [
            {
              id: 'cover-comparacion',
              description: 'Cover - Comparación',
              completed: false,
              aiContent: `### 🖼️ Cover - Comparación\n\n**Gatillo elegido:** contraste\n**Estilo de composición:** C\n**Titular sugerido:** Antes y ahora\n\n**Prompt para generar la imagen (ES):**\nPrompt en español.\n\n**Prompt para generar la imagen (EN):**\nEnglish prompt reconstructed from stage items.`,
            },
          ],
        },
      ],
    };

    const legacyItem = {
      id: 'cover-comparacion',
      description: 'Cover - Comparación',
      completed: false,
    };

    render(
      <ImageGenerationModal {...baseProps} items={[legacyItem]} launch={launchWithStageItems as any} />
    );

    const toggle = screen.getByText(/Ver prompt/i);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText(/English prompt reconstructed from stage items/i)).toBeTruthy();
    });
  });

  it('still falls back to regex extraction when no typed fields are present', async () => {
    const itemWithAiContent = {
      id: 'cover-regex',
      description: 'Cover principal',
      completed: false,
      aiContent: `### 🖼️ Cover - Beneficio Específico
**Prompt para generar la imagen (ES):**
Prompt en español.

**Prompt para generar la imagen (EN):**
English prompt extracted by regex.`,
    };

    render(
      <ImageGenerationModal {...baseProps} items={[itemWithAiContent]} />
    );

    const toggle = screen.getByText(/Ver prompt/i);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText(/English prompt extracted by regex/i)).toBeTruthy();
    });
  });

  it('builds a concise product-context fallback when no specific prompt is available', async () => {
    render(
      <ImageGenerationModal
        {...baseProps}
        chosenName="Mi Producto"
        chosenPromise="Ahorrá tiempo"
        analysis={{ productName: 'Test Product' }}
      />
    );

    fireEvent.click(screen.getByText(/Ver prompt/i));

    await waitFor(() => {
      expect(screen.getByText(/Vertical 4:5 Meta Ads thumbnail for "Mi Producto"/i)).toBeTruthy();
    });
    // The full master prompt must NOT be sent to the image model.
    expect(screen.queryByText(/Master covers prompt/i)).toBeNull();
  });

  it('falls back to the generic one-line prompt when no product context exists', async () => {
    render(
      <ImageGenerationModal {...baseProps} />
    );

    fireEvent.click(screen.getByText(/Ver prompt/i));

    await waitFor(() => {
      expect(screen.getByText(/Genera una miniatura vertical 4:5 para Meta Ads del ángulo: Cover principal/i)).toBeTruthy();
    });
  });

  it('renders a generated image preview inside the expanded accordion before confirming', async () => {
    const imageData = 'generated-image-data';
    mockProvider.generateImage = vi.fn().mockResolvedValue({
      imageData,
      mimeType: 'image/png',
    });

    render(<ImageGenerationModal {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByText(/Genera una miniatura vertical 4:5 para Meta Ads del ángulo: Cover principal/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByText(/Generar todas/i));

    await waitFor(() => {
      expect(screen.getByText(/Generada/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByText(/Ver prompt/i));

    const img = await screen.findByAltText(/Vista previa generada para Cover principal/i);
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toContain(imageData);
  });

  it('truncates prompts longer than MAX_IMAGE_PROMPT_LENGTH before rendering or sending', async () => {
    const longPrompt = 'A'.repeat(MAX_IMAGE_PROMPT_LENGTH + 1000);
    render(
      <ImageGenerationModal
        {...baseProps}
        items={[{ id: 'item-1', description: 'Cover principal', imagePromptEn: longPrompt, completed: false }]}
      />
    );

    fireEvent.click(screen.getByText(/Ver prompt/i));

    const promptDiv = await screen.findByText('A'.repeat(MAX_IMAGE_PROMPT_LENGTH));
    expect(promptDiv).toBeTruthy();
  });
});
