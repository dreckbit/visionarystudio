export type AiImageInput =
  | { type: 'base64'; mimeType: string; data: string }
  | { type: 'url'; url: string };

export interface AiRequest {
  systemPrompt: string;
  userPrompt: string;
  images?: AiImageInput[];
  temperature?: number;
  maxTokens?: number;
  model?: string;
}
