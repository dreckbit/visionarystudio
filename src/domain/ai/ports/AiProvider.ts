import { AiRequest } from '../models/AiRequest';
import { AiResponse } from '../models/AiResponse';

export interface AiProvider {
  readonly id: string;
  readonly name: string;
  generate(request: AiRequest): Promise<AiResponse>;
}
