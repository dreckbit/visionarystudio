export type AiImageInput =
  | { type: 'base64'; mimeType: string; data: string }
  | { type: 'url'; url: string };

/**
 * Optional JSON-output mode for providers that support it (e.g. Gemini
 * `responseMimeType: 'application/json'`, OpenAI `response_format: json_object`).
 * When set, the model is expected to return a JSON document strictly matching
 * the schema described in the user prompt.
 */
export type AiResponseFormat = 'json';

/**
 * Extended thinking configuration for models that support it (e.g. Gemini 2.5
 * `thinkingConfig.thinkingBudget`). When provided, the model spends additional
 * reasoning tokens before producing the final response.
 */
export interface AiThinkingConfig {
  /** Token budget reserved for the thinking phase. */
  budgetTokens: number;
  /** When true, the provider should also return the thinking trace. */
  includeThoughts?: boolean;
}

export interface AiRequest {
  systemPrompt: string;
  userPrompt: string;
  images?: AiImageInput[];
  temperature?: number;
  maxTokens?: number;
  model?: string;
  /** Force structured JSON output. Provider-dependent. */
  responseFormat?: AiResponseFormat;
  /** Extended reasoning configuration. Provider-dependent. */
  thinking?: AiThinkingConfig;
}
