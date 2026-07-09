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
 * Extended thinking configuration for models that support it.
 *
 * Gemini 3.1+ uses `thinkingConfig.thinkingLevel` with values 'minimal',
 * 'low', 'medium', 'high'. Older Gemini 2.5 calls used
 * `thinkingConfig.thinkingBudget`. Providers should prefer `level` when
 * present and fall back to `budgetTokens` for legacy callers.
 */
export interface AiThinkingConfig {
  /** Reasoning depth level (Gemini 3.1+ preferred). */
  level?: 'minimal' | 'low' | 'medium' | 'high';
  /** Token budget reserved for the thinking phase (legacy Gemini 2.5). */
  budgetTokens?: number;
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
