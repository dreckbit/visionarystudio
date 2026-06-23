import { AiConfig } from '../models/AiConfig';

export interface AiConfigRepository {
  load(): Promise<AiConfig>;
  save(config: AiConfig): Promise<void>;
}
