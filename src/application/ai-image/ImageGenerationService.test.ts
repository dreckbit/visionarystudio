import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ImageGenerationService } from './ImageGenerationService';
import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { AiImageRequest } from '@/domain/ai-image/models/AiImageRequest';
import { AiImageResponse } from '@/domain/ai-image/models/AiImageResponse';

const mockProvider: AiImageProvider = {
  id: 'mock',
  name: 'Mock Provider',
  generateImage: vi.fn(),
};

describe('ImageGenerationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (mockProvider.generateImage as ReturnType<typeof vi.fn>).mockResolvedValue({
      imageData: 'base64-image-data',
      mimeType: 'image/png',
    } as AiImageResponse);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('caps sourceImages at 4 and forwards only image data URLs', async () => {
    const service = new ImageGenerationService(mockProvider);
    const sourceImages = [
      'data:image/png;base64,one',
      'data:image/jpeg;base64,two',
      'data:image/webp;base64,three',
      'data:image/png;base64,four',
      'data:image/png;base64,five',
      'not-an-image',
      'data:text/plain;base64,ignore',
    ];

    await service.generate({
      prompt: 'a cover',
      sourceImages,
      effort: 'low',
      aspectRatio: '4:5',
    });

    const request = (mockProvider.generateImage as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as AiImageRequest;
    expect(request.sourceImages).toHaveLength(4);
    expect(request.sourceImages).toEqual([
      'data:image/png;base64,one',
      'data:image/jpeg;base64,two',
      'data:image/webp;base64,three',
      'data:image/png;base64,four',
    ]);
  });

  it('rejects non-image data URLs while keeping valid ones', async () => {
    const service = new ImageGenerationService(mockProvider);

    await service.generate({
      prompt: 'a cover',
      sourceImages: [
        'data:image/png;base64,valid',
        'data:application/pdf;base64,invalid',
        'not-a-data-url',
        '',
      ],
      effort: 'low',
      aspectRatio: '4:5',
    });

    const request = (mockProvider.generateImage as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as AiImageRequest;
    expect(request.sourceImages).toEqual(['data:image/png;base64,valid']);
  });

  it('works when no source images are provided', async () => {
    const service = new ImageGenerationService(mockProvider);

    await service.generate({
      prompt: 'a cover',
      sourceImages: [],
      effort: 'low',
      aspectRatio: '4:5',
    });

    const request = (mockProvider.generateImage as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as AiImageRequest;
    expect(request.sourceImages).toEqual([]);
  });

  it('throws when the provider returns no image data', async () => {
    (mockProvider.generateImage as ReturnType<typeof vi.fn>).mockResolvedValue({
      imageData: '',
      mimeType: 'image/png',
    } as AiImageResponse);

    const service = new ImageGenerationService(mockProvider);
    await expect(
      service.generate({
        prompt: 'a cover',
        sourceImages: [],
        effort: 'low',
        aspectRatio: '4:5',
      })
    ).rejects.toThrow(/No se recibió ninguna imagen generada/);
  });

  it('forwards the prompt and aspect ratio to the provider', async () => {
    const service = new ImageGenerationService(mockProvider);

    await service.generate({
      prompt: 'a professional cover',
      sourceImages: [],
      effort: 'high',
      aspectRatio: '16:9',
    });

    const request = (mockProvider.generateImage as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as AiImageRequest;
    expect(request.prompt).toBe('a professional cover');
    expect(request.aspectRatio).toBe('16:9');
    expect(request.effort).toBe('high');
  });
});
