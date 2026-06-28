import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { AiConfig, AiImageProviderId } from '@/domain/ai/models/AiConfig';
import { GeminiImageProvider } from './GeminiImageProvider';

export class ImageProviderFactory {
  static create(config: AiConfig, id?: AiImageProviderId): AiImageProvider {
    const providerId = id ?? config.selectedImageProvider;
    const cfg = config.providers[providerId];

    switch (providerId) {
      case 'gemini-image':
        return new GeminiImageProvider(cfg?.baseUrl);
      case 'chatgpt-image':
        // Mounted in the registry for the UI but the backend/route is out of
        // scope for this slice; fail fast if something tries to instantiate it.
        throw new Error(`ChatGPT Image is not implemented in this slice: ${providerId}`);
      default:
        throw new Error(`Image provider not supported: ${providerId}`);
    }
  }
}
