import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import ImageGenerationModal from './ImageGenerationModal';
import { ImageGenerationService } from '../../../application/ai-image/ImageGenerationService';
import { GeminiImageProvider } from '../../../infrastructure/ai-image/providers/GeminiImageProvider';

describe('ImageGenerationModal', () => {
  afterEach(() => {
    cleanup();
  });

  const baseProps = {
    isOpen: true,
    onClose: vi.fn(),
    mode: 'batch' as const,
    items: [
      { id: 'item-1', description: 'Cover principal', completed: false }
    ],
    stage: 'covers' as const,
    analysis: { referenceImages: ['data:image/png;base64,abcd'] as string[] },
    imageService: new ImageGenerationService(new GeminiImageProvider()),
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
});
