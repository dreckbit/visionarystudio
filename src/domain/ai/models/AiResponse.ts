export interface AiResponse {
  content: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    /** Tokens consumed by the thinking phase (when reported by the provider). */
    thoughtsTokens?: number;
  };
  /**
   * Thinking trace produced by models that support extended reasoning, when
   * `thinking.includeThoughts` was true on the request. Useful for debugging
   * the unified studio flow.
   */
  thoughts?: string;
  raw?: unknown;
}
