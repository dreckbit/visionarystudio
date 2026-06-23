import { Analysis } from '@/types';
import { buildMasterPrompt } from '@/utils/promptBuilder';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { AiResponse } from '@/domain/ai/models/AiResponse';
import { ImageFormatAdapter } from '@/infrastructure/ai/adapters/ImageFormatAdapter';

export interface GenerateFromAnalysisOptions {
  analysis: Partial<Analysis>;
  price2x?: number;
  price3x?: number;
}

export class AiGenerationService {
  constructor(private readonly provider: AiProvider) {}

  async generateFromAnalysis(options: GenerateFromAnalysisOptions): Promise<AiResponse> {
    const prompt = await buildMasterPrompt(options.analysis, {
      price2x: options.price2x,
      price3x: options.price3x
    });

    const images = (options.analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .map(img => ImageFormatAdapter.fromDataUrl(img));

    const request: AiRequest = {
      systemPrompt: 'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de fases solicitado.',
      userPrompt: prompt,
      images: images.length > 0 ? images : undefined,
      temperature: 0.7,
      maxTokens: 4096
    };

    return this.provider.generate(request);
  }
}
