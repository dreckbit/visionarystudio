import { AiConfigRepository } from '@/domain/ai/ports/AiConfigRepository';
import { AiConfig } from '@/domain/ai/models/AiConfig';
import { AiConfigError } from '@/domain/ai/errors/AiError';

const STORAGE_KEY = 'visionarystudio:ai-config:v1';

export class LocalStorageConfigRepository implements AiConfigRepository {
  async load(): Promise<AiConfig> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { selectedProvider: 'nano-banana-pro', providers: {} };
      }
      const parsed = JSON.parse(raw) as AiConfig;
      return {
        selectedProvider: parsed.selectedProvider ?? 'nano-banana-pro',
        providers: parsed.providers ?? {}
      };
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
