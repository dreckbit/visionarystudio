import { Analysis, ProductLaunch, AiGeneratedContent, LaunchAiStage } from '@/types';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { ImageFormatAdapter } from '@/infrastructure/ai/adapters/ImageFormatAdapter';
import { loadPrompt } from './promptLoaders';

export interface LaunchAiProgress {
  stage: LaunchAiStage;
  message: string;
  progress: number;
}

const STAGES: LaunchAiStage[] = ['mercado', 'videos', 'covers', 'landing'];

const STAGE_LABELS: Record<LaunchAiStage, string> = {
  mercado: 'Estudio de Mercado',
  videos: 'Guiones de Video',
  covers: 'Covers',
  landing: 'Landing Page'
};

function formatCOP(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return 'No indicado';
  }
  return `${Number(value).toLocaleString('es-CO')} COP`;
}

export class LaunchAiService {
  constructor(private readonly provider: AiProvider) {}

  async generateAll(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (progress: LaunchAiProgress) => void
  ): Promise<AiGeneratedContent> {
    const results: Partial<AiGeneratedContent> = {};

    for (let i = 0; i < STAGES.length; i++) {
      const stage = STAGES[i];
      const progress = Math.round(((i + 1) / STAGES.length) * 100);
      onProgress?.({
        stage,
        message: `Generando ${STAGE_LABELS[stage]}...`,
        progress
      });

      const content = await this.generateStage(stage, launch, analysis);
      results[stage] = content;
    }

    return results as AiGeneratedContent;
  }

  async generateStage(
    stage: LaunchAiStage,
    launch: ProductLaunch,
    analysis: Partial<Analysis>
  ): Promise<string> {
    const promptTemplate = await loadPrompt(stage);
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis);

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .map(img => ImageFormatAdapter.fromDataUrl(img));

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      temperature: 0.7,
      maxTokens: 4096
    };

    const response = await this.provider.generate(request);
    return response.content;
  }

  private fillPrompt(
    template: string,
    launch: ProductLaunch,
    analysis: Partial<Analysis>
  ): string {
    const replacements: Record<string, string> = {
      productName: analysis.productName || launch.productName || '',
      devReferenceName: analysis.devReferenceName || '',
      devDescription: analysis.devDescription || '',
      devReviews: analysis.devReviews || '',
      offerType: analysis.offerType || '',
      offerDetails: analysis.offerDetails || '',
      sellingAngle: analysis.sellingAngle || '',
      sellPrice: formatCOP(analysis.sellPrice),
      aov: analysis.aov || '',
      store: analysis.store || launch.store || '',
      collection: analysis.collection || '',
      country: analysis.country || launch.country || 'Colombia',
      keywords: analysis.keywords || '',
      needFulfilled: analysis.needFulfilled || ''
    };

    return Object.entries(replacements).reduce(
      (acc, [key, value]) => acc.replace(new RegExp(`{{${key}}}`, 'g'), value),
      template
    );
  }
}
