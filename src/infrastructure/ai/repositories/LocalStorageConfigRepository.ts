import { AiConfigRepository } from '@/domain/ai/ports/AiConfigRepository';
import { AiConfig, AiImageProviderId, AiProviderId } from '@/domain/ai/models/AiConfig';
import { AiConfigError } from '@/domain/ai/errors/AiError';

const STORAGE_KEY = 'visionarystudio:ai-config:v1';

const DEFAULT_TEXT_PROVIDER: AiProviderId = 'gemini-text';
const DEFAULT_IMAGE_PROVIDER: AiImageProviderId = 'gemini-image';
const VALID_TEXT_PROVIDERS: ReadonlySet<AiProviderId> = new Set([
  'gemini-text',
  'kimi-2.7-code',
  'minimax'
]);
const VALID_IMAGE_PROVIDERS: ReadonlySet<AiImageProviderId> = new Set([
  'gemini-image',
  'chatgpt-image'
]);

function isValidTextProvider(id: unknown): id is AiProviderId {
  return typeof id === 'string' && VALID_TEXT_PROVIDERS.has(id as AiProviderId);
}

function isValidImageProvider(id: unknown): id is AiImageProviderId {
  return typeof id === 'string' && VALID_IMAGE_PROVIDERS.has(id as AiImageProviderId);
}

/**
 * Normalizes a config object loaded from LocalStorage.
 *
 * - Legacy configs that only store `selectedProvider` keep working; the value
 *   is mapped to `selectedTextProvider` when it is a known text provider.
 * - Unknown or missing text providers fall back to Gemini so the UI never ends
 *   up in an unselectable state.
 * - Image provider defaults to Gemini to match the previous hard-coded image
 *   behavior.
 */
export function normalizeAiConfig(parsed: Record<string, unknown>): AiConfig {
  const legacyProvider = parsed.selectedProvider;
  const textCandidate = parsed.selectedTextProvider ?? legacyProvider;
  const imageCandidate = parsed.selectedImageProvider;

  return {
    selectedProvider: isValidTextProvider(legacyProvider)
      ? legacyProvider
      : undefined,
    selectedTextProvider: isValidTextProvider(textCandidate)
      ? textCandidate
      : DEFAULT_TEXT_PROVIDER,
    selectedImageProvider: isValidImageProvider(imageCandidate)
      ? imageCandidate
      : DEFAULT_IMAGE_PROVIDER,
    providers: (parsed.providers as AiConfig['providers']) ?? {}
  };
}

export class LocalStorageConfigRepository implements AiConfigRepository {
  async load(): Promise<AiConfig> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          selectedTextProvider: DEFAULT_TEXT_PROVIDER,
          selectedImageProvider: DEFAULT_IMAGE_PROVIDER,
          providers: {}
        };
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return normalizeAiConfig(parsed);
    } catch (err) {
      throw new AiConfigError('No se pudo leer la configuración de IA', { cause: err });
    }
  }

  async save(config: AiConfig): Promise<void> {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (err) {
      throw new AiConfigError('No se pudo guardar la configuración de IA', { cause: err });
    }
  }
}
