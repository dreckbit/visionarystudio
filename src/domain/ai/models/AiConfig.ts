export type AiProviderId = 'gemini-text' | 'nano-banana-pro' | 'openai';

export interface AiProviderConfig {
  model?: string;
  baseUrl?: string;
  extra?: Record<string, unknown>;
}

export interface AiConfig {
  selectedProvider: AiProviderId;
  providers: Partial<Record<AiProviderId, AiProviderConfig>>;
}
