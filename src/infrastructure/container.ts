import { AiConfigRepository } from '@/domain/ai/ports/AiConfigRepository';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { LocalStorageConfigRepository } from './ai/repositories/LocalStorageConfigRepository';
import { ProviderFactory } from './ai/providers/ProviderFactory';
import { AiGenerationService } from '@/application/ai/AiGenerationService';

export interface AppContainer {
  configRepository: AiConfigRepository;
  createProvider(): Promise<AiProvider>;
  createGenerationService(): Promise<AiGenerationService>;
}

export function createContainer(): AppContainer {
  const configRepository: AiConfigRepository = new LocalStorageConfigRepository();

  return {
    configRepository,
    async createProvider() {
      const config = await configRepository.load();
      return ProviderFactory.create(config);
    },
    async createGenerationService() {
      const provider = await this.createProvider();
      return new AiGenerationService(provider);
    }
  };
}
