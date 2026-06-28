import { AiImageProviderId } from '@/domain/ai-image/models/AiImageProviderId';

export type AiProviderId = 'gemini-text' | 'kimi-2.7-code' | 'minimax';

export type { AiImageProviderId };

export interface AiProviderConfig {
  model?: string;
  baseUrl?: string;
  extra?: Record<string, unknown>;
}

export interface AiConfig {
  /**
   * Legacy fallback for configs created before text/image provider split.
   * New code should prefer `selectedTextProvider` and `selectedImageProvider`.
   */
  selectedProvider?: AiProviderId;
  selectedTextProvider: AiProviderId;
  selectedImageProvider: AiImageProviderId;
  providers: Partial<Record<AiProviderId | AiImageProviderId, AiProviderConfig>>;
}
