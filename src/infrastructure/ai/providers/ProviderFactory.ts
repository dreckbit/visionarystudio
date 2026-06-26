import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiConfig } from '@/domain/ai/models/AiConfig';
import { NanoBananaProvider } from './NanoBananaProvider';
import { OpenAiProvider } from './OpenAiProvider';
import { GeminiTextProvider } from './GeminiTextProvider';

export class ProviderFactory {
  static create(config: AiConfig): AiProvider {
    const providerId = config.selectedProvider;
    const providerConfig = config.providers[providerId];

    switch (providerId) {
      case 'gemini-text':
        return new GeminiTextProvider(providerConfig?.baseUrl);
      case 'nano-banana-pro':
        return new NanoBananaProvider(providerConfig?.baseUrl);
      case 'openai':
        return new OpenAiProvider(providerConfig?.baseUrl);
      default:
        throw new Error(`Proveedor no soportado: ${providerId}`);
    }
  }
}
