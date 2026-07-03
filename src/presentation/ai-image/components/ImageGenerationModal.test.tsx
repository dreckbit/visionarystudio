import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import ImageGenerationModal, { extractImagePrompt } from './ImageGenerationModal';
import { ImageGenerationService } from '../../../application/ai-image/ImageGenerationService';
import { AiImageProvider } from '../../../domain/ai-image/ports/AiImageProvider';

describe('ImageGenerationModal', () => {
  afterEach(() => {
    cleanup();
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
  });

  it('uses the EN prompt for covers when displayed in the modal', () => {
    const itemWithBilingualPrompt = {
      id: 'cover-1',
      description: 'Cover principal',
      completed: false,
      aiContent: `### 🖼️ Cover - Beneficio Específico
**Prompt para generar la imagen (ES):**
Prompt en español.

**Prompt para generar la imagen (EN):**
English prompt for the cover image.`,
    };

    render(
      <ImageGenerationModal {...baseProps} items={[itemWithBilingualPrompt]} />
    );

    const toggle = screen.getByText(/Ver prompt/i);
    fireEvent.click(toggle);

    expect(screen.getByText(/English prompt for the cover image/i)).toBeTruthy();
    expect(screen.queryByText(/Prompt en español/i)).toBeNull();
  });

  it('renders a generated image preview inside the expanded accordion before confirming', async () => {
    const imageData = 'generated-image-data';
    mockProvider.generateImage = vi.fn().mockResolvedValue({
      imageData,
      mimeType: 'image/png',
    });

    render(<ImageGenerationModal {...baseProps} />);

    fireEvent.click(screen.getByText(/Generar todas/i));

    await waitFor(() => {
      expect(screen.getByText(/Generada/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByText(/Ver prompt/i));

    const img = await screen.findByAltText(/Vista previa generada para Cover principal/i);
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toContain(imageData);
  });

  it('shows a per-item regenerate button that triggers a new generation', async () => {
    const imageData = 'first-image-data';
    mockProvider.generateImage = vi.fn().mockResolvedValue({
      imageData,
      mimeType: 'image/png',
    });

    render(<ImageGenerationModal {...baseProps} />);

    fireEvent.click(screen.getByText(/Generar todas/i));

    await waitFor(() => {
      expect(screen.getByText(/Generada/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByText(/Ver prompt/i));

    const regenerateButton = await screen.findByText(/Regenerar este/i);
    expect(regenerateButton).toBeTruthy();

    fireEvent.click(regenerateButton);

    await waitFor(() => {
      expect(mockProvider.generateImage).toHaveBeenCalledTimes(2);
    });
  });
});
