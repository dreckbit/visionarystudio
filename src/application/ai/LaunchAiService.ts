import { Analysis, ProductLaunch, AiGeneratedContent, LaunchAiStage, LaunchStageItem } from '@/types';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { ImageFormatAdapter } from '@/infrastructure/ai/adapters/ImageFormatAdapter';
import { loadPrompt } from './promptLoaders';
import { fillCoversPrompt } from './coversPromptFiller';

export interface LaunchAiProgress {
  stage: LaunchAiStage;
  message: string;
  progress: number;
}

const STAGES: LaunchAiStage[] = ['naming', 'mercado', 'assets', 'covers', 'landing'];

const STAGE_LABELS: Record<LaunchAiStage, string> = {
  naming: 'Naming & Promesa',
  mercado: 'Estudio de Mercado',
  assets: 'Assets Creativos',
  covers: 'Covers',
  landing: 'Landing Page'
};

const STAGE_PROGRESS_LABELS: Record<LaunchAiStage, string> = {
  naming: 'Naming',
  mercado: 'Mercado',
  assets: 'Assets',
  covers: 'Covers',
  landing: 'Landing'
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

      const report = (subProgress: number, message: string) => {
        const totalProgress = Math.round(i * 20 + subProgress * 0.2);
        onProgress?.({
          stage,
          message: `Etapa ${i + 1}/5: ${STAGE_PROGRESS_LABELS[stage]} — ${message}`,
          progress: totalProgress
        });
      };

      report(0, 'Iniciando...');

      const content = await this.generateStage(
        stage,
        launch,
        analysis,
        (subProgress, message) => report(subProgress, message)
      );

      results[stage] = content;
      report(100, 'Completada');
    }

    return results as AiGeneratedContent;
  }

  async generateStage(
    stage: LaunchAiStage,
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void,
    instructionSuffix?: string
  ): Promise<string> {
    onProgress?.(5, 'Cargando prompt...');
    const promptTemplate = await loadPrompt(stage);

    onProgress?.(15, 'Enviando solicitud...');
    let userPrompt = this.fillPrompt(promptTemplate, launch, analysis, stage);
    if (instructionSuffix) {
      userPrompt += `\n\n${instructionSuffix}`;
    }

    const images = this.shouldIncludeImages(stage)
      ? (analysis.referenceImages ?? [])
          .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
          .slice(0, 4)
          .map(img => ImageFormatAdapter.fromDataUrl(img))
      : [];

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      temperature: 0.7,
      maxTokens: 4096
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    return response.content;
  }

  async generateStageItem(
    stage: LaunchAiStage,
    item: LaunchStageItem,
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<string> {
    const suffix = this.buildItemInstruction(stage, item);
    return this.generateStage(stage, launch, analysis, onProgress, suffix);
  }

  private buildItemInstruction(stage: LaunchAiStage, item: LaunchStageItem): string {
    switch (stage) {
      case 'mercado':
        return `Generá el reporte para el item: "${item.description}".`;
      case 'assets':
        return `Generá ÚNICAMENTE el ángulo "${item.description}". Incluí Scene, Sample Context y Guión. No generes otros ángulos ni la sección de música.`;
      case 'landing':
        return `Generá ÚNICAMENTE la sección "${item.description}". No generes otras secciones.`;
      case 'covers':
        return `Generá ÚNICAMENTE el cover "${item.description}". No generes otros covers.`;
      default:
        return `Generá ÚNICAMENTE el item "${item.description}".`;
    }
  }

  private shouldIncludeImages(stage?: LaunchAiStage): boolean {
    // Reference images help the model understand the product visually.
    // Include them in all stages except naming, which is text-only.
    return stage === 'mercado' || stage === 'covers' || stage === 'landing' || stage === 'assets';
  }

  private fillPrompt(
    template: string,
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    stage?: LaunchAiStage
  ): string {
    const replacements: Record<string, string> = {
      productName: analysis.productName || launch.productName || '',
      chosenName: launch.chosenName || analysis.productName || launch.productName || '',
      chosenPromise: launch.chosenPromise || analysis.sellingAngle || '',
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
      needFulfilled: analysis.needFulfilled || '',
      painPoint: launch.marketInsight?.painPoint || '',
      dreamOutcome: launch.marketInsight?.dreamOutcome || '',
      buyerAvatar: launch.marketInsight?.buyerAvatar || '',
      buyerStrata: launch.marketInsight?.buyerStrata || '',
      localSlang: launch.marketInsight?.localSlang || '',
      fears: launch.marketInsight?.fears || '',
      objections: launch.marketInsight?.objections || '',
      marketAngle: launch.marketInsight?.sellingAngle || '',
      verdict: launch.marketInsight?.verdict || ''
    };

    // Variables específicas de covers se rellenan en fillCoversPrompt.

    let result = Object.entries(replacements).reduce(
      (acc, [key, value]) => acc.replace(new RegExp(`{{${key}}}`, 'g'), value),
      template
    );

    if (stage === 'covers') {
      result = fillCoversPrompt(result, analysis, launch.marketInsight);
    }

    return result;
  }
}
