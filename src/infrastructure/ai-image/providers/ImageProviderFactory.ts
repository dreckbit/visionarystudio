import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { AiConfig, AiImageProviderId } from '@/domain/ai/models/AiConfig';
import { GeminiImageProvider } from './GeminiImageProvider';
import { ChatGPTImageProvider } from './ChatGPTImageProvider';

export class ImageProviderFactory {
  static create(config: AiConfig, id?: AiImageProviderId): AiImageProvider {
    const providerId = id ?? config.selectedImageProvider;
    const cfg = config.providers[providerId];

    switch (providerId) {
      case 'gemini-image':
        return new GeminiImageProvider(cfg?.baseUrl);
      case 'chatgpt-image':
        return new ChatGPTImageProvider(cfg?.baseUrl);
      default:
        throw new Error(`Image provider not supported: ${providerId}`);
    }
  }
}
