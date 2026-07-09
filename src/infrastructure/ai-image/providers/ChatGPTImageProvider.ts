import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { AiImageRequest, ImageEffort, AspectRatio } from '@/domain/ai-image/models/AiImageRequest';
import { AiImageResponse } from '@/domain/ai-image/models/AiImageResponse';
import { AiProviderError } from '@/domain/ai/errors/AiError';

const DEFAULT_MODEL = 'gpt-image-2';
const DEFAULT_OUTPUT_FORMAT = 'png';

const EFFORT_TO_QUALITY: Record<ImageEffort, 'low' | 'medium' | 'high'> = {
  low: 'low',
  medium: 'medium',
  high: 'high',
};

const ASPECT_RATIO_TO_SIZE: Record<AspectRatio, string> = {
  '1:1': '1024x1024',
  '16:9': '1536x864',
  '9:16': '864x1536',
  '4:3': '1536x1152',
  '3:4': '1152x1536',
  '5:4': '1280x1024',
  '4:5': '1024x1280',
};

export class ChatGPTImageProvider implements AiImageProvider {
  readonly id = 'chatgpt-image';
  readonly name = 'ChatGPT Image';

  constructor(private readonly baseUrl: string = '') {}

  async generateImage(request: AiImageRequest): Promise<AiImageResponse> {
    const url = `${this.baseUrl || ''}/api/ai/chatgpt-image/generate`;

    const body = {
      prompt: request.prompt,
      sourceImages: request.sourceImages ?? [],
      size: ASPECT_RATIO_TO_SIZE[request.aspectRatio],
      quality: EFFORT_TO_QUALITY[request.effort],
      outputFormat: DEFAULT_OUTPUT_FORMAT,
      model: request.model ?? DEFAULT_MODEL,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new AiProviderError(
        errorData.error || `ChatGPT Image error ${response.status}`,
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
