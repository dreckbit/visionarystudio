import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { AiResponse } from '@/domain/ai/models/AiResponse';

export class FakeProvider implements AiProvider {
  readonly id = 'fake';
  readonly name = 'Fake Provider';
  constructor(private readonly result: string) {}
  async generate(request: AiRequest): Promise<AiResponse> {
    return { content: `${this.result}\n\nSystem: ${request.systemPrompt.slice(0, 50)}...` };
  }
}
