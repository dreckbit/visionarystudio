import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { AiImageRequest, ImageEffort, AspectRatio } from '@/domain/ai-image/models/AiImageRequest';
import { AiImageResponse } from '@/domain/ai-image/models/AiImageResponse';
import { AiProviderError } from '@/domain/ai/errors/AiError';

const EFFORT_TO_SIZE: Record<ImageEffort, string> = {
  low: '1K',
  medium: '2K',
  high: '4K',
};

const EFFORT_TO_MODEL: Record<ImageEffort, string> = {
  low: 'gemini-3.1-flash-image',
  medium: 'gemini-3.1-flash-image',
  high: 'gemini-3.1-flash-image',
};

export class GeminiImageProvider implements AiImageProvider {
  readonly id = 'gemini-image';
  readonly name = 'Gemini';

  constructor(private readonly baseUrl: string = '') {}

  async generateImage(request: AiImageRequest): Promise<AiImageResponse> {
    const url = `${this.baseUrl || ''}/api/ai/gemini-image/generate`;

    const imageSize = EFFORT_TO_SIZE[request.effort];
    const model = request.model ?? EFFORT_TO_MODEL[request.effort];

    const body = {
      prompt: request.prompt,
      sourceImages: request.sourceImages ?? [],
      aspectRatio: request.aspectRatio,
      imageSize,
      model,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new AiProviderError(
        errorData.error || `Gemini image error ${response.status}`,
        this.id,
        response.status
      );
    }

    const data = await response.json();

    return {
      imageData: data.imageData,
      mimeType: data.mimeType ?? 'image/png',
      stepText: data.stepText ?? undefined,
      raw: data,
    };
  }
}
