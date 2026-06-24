import { Analysis } from '@/types';
import { buildMasterPrompt } from '@/utils/promptBuilder';
import { AiPromptGenerator } from '../../domain/ports/AiPromptGenerator';

export class MasterPromptGenerator implements AiPromptGenerator {
  async generate(product: Analysis): Promise<string> {
    return buildMasterPrompt(product);
  }
}
