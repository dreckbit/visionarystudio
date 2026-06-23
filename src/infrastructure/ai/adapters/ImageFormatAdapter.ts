import { AiImageInput } from '@/domain/ai/models/AiRequest';

export class ImageFormatAdapter {
  static toInlineContent(image: AiImageInput): {
    type: 'image_url';
    image_url: { url: string };
  } {
    return {
      type: 'image_url',
      image_url: {
        url: image.type === 'base64'
          ? `data:${image.mimeType};base64,${image.data}`
          : image.url
      }
    };
  }

  static toOpenAiImageUrl(image: AiImageInput): {
    type: 'image_url';
    image_url: { url: string; detail?: 'low' | 'high' | 'auto' };
  } {
    return {
      type: 'image_url',
      image_url: {
        url: image.type === 'base64'
          ? `data:${image.mimeType};base64,${image.data}`
          : image.url,
        detail: 'auto'
      }
    };
  }

  static fromDataUrl(dataUrl: string): AiImageInput {
    const match = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
    if (!match) {
      throw new Error('Invalid image data URL');
    }
    return { type: 'base64', mimeType: match[1], data: match[2] };
  }
}
