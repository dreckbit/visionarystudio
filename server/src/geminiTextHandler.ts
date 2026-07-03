/**
 * Gemini text generation — pure functions for request body assembly and
 * response parsing. These are the testable seams of the `/api/ai/gemini-text`
 * proxy and are kept free of any Express or fetch dependency so the
 * transformation logic can be unit-tested in isolation.
 */

export interface GeminiTextInput {
  systemPrompt?: string;
  userPrompt: string;
  images?: { type: string; mimeType?: string; data?: string }[];
  temperature?: number;
  maxTokens?: number;
  model?: string;
  responseFormat?: 'json';
  thinking?: { level?: 'minimal' | 'low' | 'medium' | 'high'; budgetTokens?: number; includeThoughts?: boolean };
}

export interface GeminiTextGenerationConfig {
  temperature: number;
  maxOutputTokens: number;
  responseMimeType?: 'application/json';
  thinkingConfig?: { thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high'; thinkingBudget?: number; includeThoughts?: boolean };
}

export interface GeminiTextRequestBody {
  contents: {
    role: 'user';
    parts: ({ text?: string; inlineData?: { mimeType: string; data: string } })[];
  }[];
  generationConfig: GeminiTextGenerationConfig;
  systemInstruction?: { parts: { text: string }[] };
}

export type GeminiRequestBuildError =
  | { kind: 'missing_user_prompt' }
  | { kind: 'invalid_response_format'; received: unknown }
  | { kind: 'invalid_thinking_budget'; received: unknown }
  | { kind: 'invalid_thinking_level'; received: unknown };

export type GeminiRequestBuildResult =
  | { ok: true; body: GeminiTextRequestBody }
  | { ok: false; error: GeminiRequestBuildError };

/**
 * Validate the inbound payload and assemble the body that will be sent to the
 * Gemini `generateContent` endpoint. Pure function: no I/O, no mutation.
 */
export function buildGeminiTextRequestBody(
  input: GeminiTextInput,
  apiKey: string
): GeminiRequestBuildResult {
  if (!apiKey || typeof apiKey !== 'string') {
    return { ok: false, error: { kind: 'missing_user_prompt' } };
  }
  if (!input.userPrompt || typeof input.userPrompt !== 'string') {
    return { ok: false, error: { kind: 'missing_user_prompt' } };
  }

  if (input.responseFormat !== undefined && input.responseFormat !== 'json') {
    return {
      ok: false,
      error: { kind: 'invalid_response_format', received: input.responseFormat },
    };
  }

  let thinkingConfig: GeminiTextGenerationConfig['thinkingConfig'];
  if (input.thinking && typeof input.thinking === 'object') {
    const validLevels: Array<'minimal' | 'low' | 'medium' | 'high'> = ['minimal', 'low', 'medium', 'high'];
    if (input.thinking.level !== undefined) {
      if (!validLevels.includes(input.thinking.level)) {
        return {
          ok: false,
          error: { kind: 'invalid_thinking_level', received: input.thinking.level },
        };
      }
      thinkingConfig = { thinkingLevel: input.thinking.level };
    } else if (input.thinking.budgetTokens !== undefined) {
      const raw = input.thinking.budgetTokens;
      const budget = Number(raw);
      if (!Number.isFinite(budget) || budget < 0) {
        return {
          ok: false,
          error: { kind: 'invalid_thinking_budget', received: raw },
        };
      }
      thinkingConfig = { thinkingBudget: Math.floor(budget) };
    }
    if (thinkingConfig && input.thinking.includeThoughts === true) {
      thinkingConfig.includeThoughts = true;
    }
  }

  const generationConfig: GeminiTextGenerationConfig = {
    temperature: input.temperature ?? 0.7,
    maxOutputTokens: input.maxTokens ?? 4096,
  };
  if (input.responseFormat === 'json') {
    generationConfig.responseMimeType = 'application/json';
  }
  if (thinkingConfig) {
    generationConfig.thinkingConfig = thinkingConfig;
  }

  const parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [
    { text: input.userPrompt },
  ];
  if (Array.isArray(input.images)) {
    for (const img of input.images) {
      if (img && img.type === 'base64' && img.mimeType && img.data) {
        parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
      }
    }
  }

  const body: GeminiTextRequestBody = {
    contents: [{ role: 'user', parts }],
    generationConfig,
  };
  if (input.systemPrompt && typeof input.systemPrompt === 'string') {
    body.systemInstruction = { parts: [{ text: input.systemPrompt }] };
  }
  // Reference apiKey so the type is consumed by this module and
  // future implementations that need to sign the request inline.
  void apiKey;

  return { ok: true, body };
}

/**
 * Parse a Gemini `generateContent` response into the proxy response shape.
 * Splits `thought: true` parts from the final text and surfaces token usage.
 */
export interface GeminiProxyResponse {
  content: string;
  thoughts: string | null;
  usage: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens: number;
    thoughtsTokens?: number;
  };
}

export interface GeminiApiResponse {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
      thoughtsTokenCount?: number;
    };
  }[];
  error?: { message?: string };
}

export function parseGeminiTextResponse(data: GeminiApiResponse): GeminiProxyResponse {
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const textParts: string[] = [];
  const thoughtParts: string[] = [];
  for (const part of parts) {
    if (typeof part.text !== 'string') continue;
    if (part.thought === true) {
      thoughtParts.push(part.text);
    } else {
      textParts.push(part.text);
    }
  }
  const usageMeta = data.candidates?.[0]?.usageMetadata;
  return {
    content: textParts.join(''),
    thoughts: thoughtParts.length > 0 ? thoughtParts.join('\n') : null,
    usage: {
      promptTokens: usageMeta?.promptTokenCount,
      completionTokens: usageMeta?.candidatesTokenCount,
      totalTokens: usageMeta?.totalTokenCount ?? 0,
      thoughtsTokens: usageMeta?.thoughtsTokenCount,
    },
  };
}
