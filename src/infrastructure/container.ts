import { AiConfigRepository } from '@/domain/ai/ports/AiConfigRepository';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiImageProvider } from '@/domain/ai-image/ports/AiImageProvider';
import { LocalStorageConfigRepository } from './ai/repositories/LocalStorageConfigRepository';
import { ProviderFactory } from './ai/providers/ProviderFactory';
import { ImageProviderFactory } from './ai-image/providers/ImageProviderFactory';
import { AiGenerationService } from '@/application/ai/AiGenerationService';
import { ImageGenerationService } from '@/application/ai-image/ImageGenerationService';

export interface AppContainer {
  configRepository: AiConfigRepository;
  createProvider(): Promise<AiProvider>;
  createImageProvider(): Promise<AiImageProvider>;
  createGenerationService(): Promise<AiGenerationService>;
  createImageGenerationService(): Promise<ImageGenerationService>;
}

export function createContainer(): AppContainer {
  const configRepository: AiConfigRepository = new LocalStorageConfigRepository();

  return {
    configRepository,
    async createProvider() {
      const config = await configRepository.load();
      return ProviderFactory.create(config);
    },
    async createImageProvider() {
      const config = await configRepository.load();
      return ImageProviderFactory.create(config);
    },
    async createGenerationService() {
      const provider = await this.createProvider();
      return new AiGenerationService(provider);
    },
    async createImageGenerationService() {
      const provider = await this.createImageProvider();
      return new ImageGenerationService(provider);
    }
  };
}
