import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiConfig, AiProviderId } from '@/domain/ai/models/AiConfig';
import { GeminiTextProvider } from './GeminiTextProvider';

export class ProviderFactory {
  static create(config: AiConfig, id?: AiProviderId): AiProvider {
    const providerId = id ?? config.selectedTextProvider ?? config.selectedProvider;
    const providerConfig = config.providers[providerId];

    switch (providerId) {
      case 'gemini-text':
        return new GeminiTextProvider(providerConfig?.baseUrl);
      default:
        throw new Error(`Proveedor no soportado: ${providerId}`);
    }
  }
}
