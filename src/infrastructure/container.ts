import { AiConfigRepository } from '@/domain/ai/ports/AiConfigRepository';
import { LocalStorageConfigRepository } from './ai/repositories/LocalStorageConfigRepository';
import { ProviderFactory } from './ai/providers/ProviderFactory';
import { AiGenerationService } from '@/application/ai/AiGenerationService';

export interface AppContainer {
  configRepository: AiConfigRepository;
  createGenerationService(): Promise<AiGenerationService>;
}

export function createContainer(): AppContainer {
  const configRepository: AiConfigRepository = new LocalStorageConfigRepository();

  return {
    configRepository,
    async createGenerationService() {
      const config = await configRepository.load();
      const provider = ProviderFactory.create(config);
      return new AiGenerationService(provider);
    }
  };
}
