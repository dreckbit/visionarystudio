import { Analysis } from '@/types';

export interface AiPromptGenerator {
  generate(product: Analysis): Promise<string>;
}
