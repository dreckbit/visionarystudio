import { AiImageRequest } from '../models/AiImageRequest';
import { AiImageResponse } from '../models/AiImageResponse';

export interface AiImageProvider {
  readonly id: string;
  readonly name: string;
  generateImage(request: AiImageRequest): Promise<AiImageResponse>;
}
