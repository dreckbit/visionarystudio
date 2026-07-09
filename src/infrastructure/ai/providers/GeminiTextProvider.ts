import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { AiResponse } from '@/domain/ai/models/AiResponse';
import { AiProviderError } from '@/domain/ai/errors/AiError';

interface ProviderResponseBody {
  content: string;
  thoughts?: string | null;
  usage?: {
    totalTokens?: number;
    thoughtsTokens?: number;
  };
}

export class GeminiTextProvider implements AiProvider {
  readonly id = 'gemini-text';
  readonly name = 'Gemini Text';

  constructor(private readonly baseUrl: string = '') {}

  async generate(request: AiRequest): Promise<AiResponse> {
    const url = `${this.baseUrl || ''}/api/ai/gemini-text/generate`;

    const body = {
      systemPrompt: request.systemPrompt,
      userPrompt: request.userPrompt,
      images: request.images,
      temperature: request.temperature ?? 0.7,
      maxTokens: request.maxTokens ?? 4096,
      model: request.model ?? 'gemini-3.1-pro-preview',
      responseFormat: request.responseFormat,
      thinking: request.thinking,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new AiProviderError(
        (data as { error?: string }).error || `Gemini Text error ${response.status}`,
        this.id,
        response.status
      );
    }

    const data = (await response.json()) as ProviderResponseBody;
    const thoughts = typeof data.thoughts === 'string' && data.thoughts.length > 0
      ? data.thoughts
      : undefined;
    return {
      content: data.content,
      thoughts,
      usage: data.usage
        ? {
            totalTokens: data.usage.totalTokens ?? 0,
            thoughtsTokens: data.usage.thoughtsTokens,
          }
        : undefined,
      raw: data,
    };
  }
}
