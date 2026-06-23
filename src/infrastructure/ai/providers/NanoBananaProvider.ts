import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { AiResponse } from '@/domain/ai/models/AiResponse';
import { AiProviderError } from '@/domain/ai/errors/AiError';
import { ImageFormatAdapter } from '../adapters/ImageFormatAdapter';

export class NanoBananaProvider implements AiProvider {
  readonly id = 'nano-banana-pro';
  readonly name = 'Nano Banana Pro';

  constructor(private readonly baseUrl: string = '') {}

  async generate(request: AiRequest): Promise<AiResponse> {
    const url = `${this.baseUrl || ''}/api/ai/nano-banana-pro`;

    const body = {
      model: request.model ?? 'nano-banana-pro',
      messages: [
        { role: 'system', content: request.systemPrompt },
        {
          role: 'user',
          content: [
            { type: 'text', text: request.userPrompt },
            ...(request.images?.map(img => ImageFormatAdapter.toInlineContent(img)) ?? [])
          ]
        }
      ],
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 4096
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new AiProviderError(
        `Nano Banana Pro error ${response.status}`,
        this.id,
        response.status
      );
    }

    const data = await response.json();
    return {
      content: data.choices?.[0]?.message?.content ?? '',
      usage: data.usage,
      raw: data
    };
  }
}
