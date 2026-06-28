import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiConfig, AiProviderId } from '@/domain/ai/models/AiConfig';
import { GeminiTextProvider } from './GeminiTextProvider';

export class ProviderFactory {
  static create(config: AiConfig, id?: AiProviderId): AiProvider {
    const requestedId = id ?? config.selectedTextProvider ?? config.selectedProvider;
    // Guard against legacy/unknown IDs stored in LocalStorage before the
    // registry validation existed. Fall back to Gemini so generation keeps
    // working and the user can switch provider from the UI.
    const providerId = isValidTextProvider(requestedId) ? requestedId : 'gemini-text';
    const providerConfig = config.providers[providerId];

    switch (providerId) {
      case 'gemini-text':
        return new GeminiTextProvider(providerConfig?.baseUrl);
      default:
        throw new Error(`Proveedor no soportado: ${providerId}`);
    }
  }
}

function isValidTextProvider(id: unknown): id is AiProviderId {
  return typeof id === 'string' && ['gemini-text', 'kimi-2.7-code', 'minimax'].includes(id);
}
