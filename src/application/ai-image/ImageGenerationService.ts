import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { AiImageRequest, ImageEffort, AspectRatio } from '@/domain/ai-image/models/AiImageRequest';
import { AiImageResponse } from '@/domain/ai-image/models/AiImageResponse';

export interface ImageGenerationProgress {
  message: string;
  progress: number;
}

export class ImageGenerationService {
  constructor(private readonly provider: AiImageProvider) {}

  async generateCovers(
    prompt: string,
    sourceImages: string[],
    effort: ImageEffort = 'low',
    aspectRatio: AspectRatio = '4:5',
    onProgress?: (progress: ImageGenerationProgress) => void
  ): Promise<AiImageResponse> {
    return this.generate({
      prompt,
      sourceImages,
      effort,
      aspectRatio,
    }, onProgress);
  }

  async generateLandingPage(
    prompt: string,
    sourceImages: string[],
    effort: ImageEffort = 'low',
    aspectRatio: AspectRatio = '16:9',
    onProgress?: (progress: ImageGenerationProgress) => void
  ): Promise<AiImageResponse> {
    return this.generate({
      prompt,
      sourceImages,
      effort,
      aspectRatio,
    }, onProgress);
  }

  async generate(
    request: AiImageRequest,
    onProgress?: (progress: ImageGenerationProgress) => void
  ): Promise<AiImageResponse> {
    onProgress?.({ message: 'Preparando solicitud...', progress: 10 });

    const validImages = (request.sourceImages ?? [])
      .filter(img => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 4);

    // Reference images are forwarded unchanged to the selected provider.
    // Payload-size limits depend on the provider implementation; review them
    // when enabling additional image providers in follow-up slices.
    onProgress?.({ message: 'Enviando a generación...', progress: 30 });

    const response = await this.provider.generateImage({
      ...request,
      sourceImages: validImages,
    });

    onProgress?.({ message: 'Procesando resultado...', progress: 80 });

    if (!response.imageData) {
      throw new Error('No se recibió ninguna imagen generada');
    }

    onProgress?.({ message: '¡Imagen generada!', progress: 100 });

    return response;
  }

  static toDataUrl(imageData: string, mimeType: string): string {
    return `data:${mimeType};base64,${imageData}`;
  }

  static downloadImage(imageData: string, mimeType: string, filename: string): void {
    const dataUrl = ImageGenerationService.toDataUrl(imageData, mimeType);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
