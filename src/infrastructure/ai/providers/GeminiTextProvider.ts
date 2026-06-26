import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { AiResponse } from '@/domain/ai/models/AiResponse';
import { AiProviderError } from '@/domain/ai/errors/AiError';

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
      model: request.model,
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

    const data = (await response.json()) as { content: string; usage?: { totalTokens?: number } };
    return {
      content: data.content,
      raw: data,
    };
  }
}
