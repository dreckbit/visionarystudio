import {
  Analysis,
  ProductLaunch,
  AiGeneratedContent,
  LaunchAiStage,
  LaunchStageItem,
  StudioPiecePatch,
  StudioPieceType,
  UnifiedStudio,
  MarketInsight,
  NamingOption,
  GeneratedCoverSpec,
  VisualIdentity,
} from '@/types';
import { AiProvider } from '@/domain/ai/ports/AiProvider';
import { AiRequest } from '@/domain/ai/models/AiRequest';
import { AiValidationError } from '@/domain/ai/errors/AiError';
import { ImageFormatAdapter } from '@/infrastructure/ai/adapters/ImageFormatAdapter';
import {
  loadPrompt,
  loadStudioPrompt,
  loadVisualIdentityPrompt,
  loadCoverPrompt,
  loadLandingCopyPrompt,
  loadLandingVisualPrompt,
} from './promptLoaders';
import { fillCoversPrompt } from './coversPromptFiller';
import {
  parseAndValidateStudio,
  parseAndValidatePiecePatch,
  validateMarketStudyOutput,
  validateNamingOutput,
  validateCoversOutput,
  type StudioValidationError,
} from './studioSchema';
import {
  parseAndValidateVisualIdentity,
  formatVisualIdentityError,
} from './visualIdentitySchema';
import {
  parseMarketInsight,
  parseMarketInsightFromJson,
  parseNamingOptions,
  assetsResultToItems,
  copyResultToItems,
  parseLandingOutput,
  parseCoversOutput,
} from './resultConverters';
import { PromptVariableResolver } from './PromptVariableResolver';
import { normalizeTitle } from './resultConverters';

export interface LaunchAiProgress {
  stage: LaunchAiStage;
  message: string;
  progress: number;
}

const STAGES: LaunchAiStage[] = ['naming', 'mercado', 'assets', 'copy', 'covers', 'landing'];

const STAGE_LABELS: Record<LaunchAiStage, string> = {
  naming: 'Naming & Promesa',
  mercado: 'Estudio de Mercado',
  assets: 'Assets Creativos',
  copy: 'Ad Copy',
  covers: 'Covers',
  landing: 'Landing Page'
};

const STAGE_PROGRESS_LABELS: Record<LaunchAiStage, string> = {
  naming: 'Naming',
  mercado: 'Mercado',
  assets: 'Assets',
  copy: 'Copy',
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
        const totalProgress = Math.round((i * 100 + subProgress) / STAGES.length);
        onProgress?.({
          stage,
          message: `Etapa ${i + 1}/${STAGES.length}: ${STAGE_PROGRESS_LABELS[stage]} — ${message}`,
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
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: stage === 'mercado' || stage === 'covers' ? 12000 : 4096,
      thinking: { level: stage === 'mercado' ? 'low' : 'high' },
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

  /**
   * Generate the market study stage.
   *
   * Loads the `mercado` prompt, calls Gemini with the upgraded creative
   * model/temperature, parses the text into a `MarketInsight`, and validates
   * that both `marketInsight` and `marketAngle` are present. Throws
   * `AiValidationError` when validation fails so the caller can show a retry
   * message and preserve prior successful stages.
   */
  async generateMarketStudy(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<{ content: string; insight: MarketInsight }> {
    onProgress?.(5, 'Cargando prompt de mercado...');
    const promptTemplate = await loadPrompt('mercado');

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis, 'mercado');

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 2)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 12000,
      thinking: { level: 'low' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const marketInsight =
      parseMarketInsightFromJson(response.content) ??
      parseMarketInsight(response.content);

    const validation = validateMarketStudyOutput(marketInsight);
    if (validation.ok === false) {
      throw new AiValidationError(
        `El resultado de mercado no es válido: ${validation.field}.`
      );
    }

    onProgress?.(100, 'Estudio de mercado completado');
    return { content: response.content, insight: marketInsight };
  }

  /**
   * Generate the naming stage.
   *
   * Loads the `naming-promise` prompt, calls Gemini with the upgraded creative
   * model/temperature, parses exactly five naming options, and validates that
   * each promise is ≤ 7 words. Throws `AiValidationError` on failure.
   */
  async generateNaming(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<NamingOption[]> {
    onProgress?.(5, 'Cargando prompt de naming...');
    const promptTemplate = await loadPrompt('naming');

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis, 'naming');

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const options = parseNamingOptions(response.content);

    const validation = validateNamingOutput(options);
    if (validation.ok === false) {
      throw new AiValidationError(
        `El resultado de naming no es válido: ${validation.field}.`
      );
    }

    onProgress?.(100, 'Naming completado');
    return options;
  }

  /**
   * Generate the assets stage.
   *
   * Loads the `assets` prompt, calls Gemini with the upgraded creative
   * model/temperature, and parses the text into `LaunchStageItem[]` using the
   * existing `assetsResultToItems` converter. Only validates that the result is
   * non-empty; structural parsing is handled by the converter. Throws
   * `AiValidationError` when the model returns empty output.
   */
  async generateAssets(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<LaunchStageItem[]> {
    onProgress?.(5, 'Cargando prompt de assets...');
    const promptTemplate = await loadPrompt('assets');

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis, 'assets');

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 4)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const items = assetsResultToItems(response.content);

    if (items.length === 0) {
      throw new AiValidationError(
        'El resultado de assets no es válido: no se generó ningún item.'
      );
    }

    onProgress?.(100, 'Assets completados');
    return items;
  }

  /**
   * Generate the copy stage.
   *
   * Loads the `copy` prompt, calls Gemini with the upgraded creative
   * model/temperature, and parses the markdown output into `LaunchStageItem[]`
   * using `copyResultToItems`. Validates that exactly 5 canonical angles are
   * returned. Throws `AiValidationError` when the model returns empty or
   * malformed output.
   */
  async generateCopy(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<LaunchStageItem[]> {
    onProgress?.(5, 'Cargando prompt de copy...');
    const promptTemplate = await loadPrompt('copy');

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis, 'copy');

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const items = copyResultToItems(response.content);

    if (items.length !== 5) {
      throw new AiValidationError(
        'El resultado de copy no es válido: se requieren 5 ángulos.'
      );
    }

    onProgress?.(100, 'Copy completado');
    return items;
  }

  /**
   * Generate the landing stage.
   *
   * Loads the `landing` prompt, calls Gemini with the upgraded creative
   * model/temperature, and parses the text into `LaunchStageItem[]` using the
   * existing `parseLandingOutput` converter. Validates that the result contains
   * at least 2 sections (landing has 7 canonical sections). Throws
   * `AiValidationError` when the model returns empty or insufficient output.
   */
  async generateLanding(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<LaunchStageItem[]> {
    onProgress?.(5, 'Cargando prompt de landing...');
    const promptTemplate = await loadPrompt('landing');

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis, 'landing');

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 4)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const items = parseLandingOutput(response.content);

    if (items.length < 2) {
      throw new AiValidationError(
        'El resultado de landing no es válido: se requieren al menos 2 secciones.'
      );
    }

    onProgress?.(100, 'Landing completado');
    return items;
  }

  /**
   * Generate the covers stage.
   *
   * Loads the `covers` prompt, calls Gemini with the upgraded creative
   * model/temperature, forwards up to four reference images, and parses the
   * bilingual text output into `GeneratedCoverSpec[]`. Validates that exactly
   * five covers are returned, each with a valid angle, a headline of ≤ 5 words,
   * and both Spanish and English image prompts. Throws `AiValidationError` on
   * failure.
   */
  async generateCovers(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<GeneratedCoverSpec[]> {
    onProgress?.(5, 'Cargando prompt de covers...');
    const promptTemplate = await loadPrompt('covers');

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis, 'covers');

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 4)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato de la etapa solicitada.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 12000,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const covers = parseCoversOutput(response.content);

    const validation = validateCoversOutput(covers);
    if (validation.ok === false) {
      throw new AiValidationError(
        `El resultado de covers no es válido: ${validation.field}.`
      );
    }

    onProgress?.(100, 'Covers completados');
    return covers;
  }

  /**
   * Generate the visual identity (ADN Visual) for a launch.
   *
   * Loads the `skill-03-adn-visual` prompt, calls the provider with up to four
   * reference images, parses the JSON response, and validates it against the
   * `VisualIdentity` schema. Throws `AiValidationError` when validation fails.
   */
  async generateVisualIdentity(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<VisualIdentity> {
    onProgress?.(5, 'Cargando prompt de ADN Visual...');
    const promptTemplate = await loadVisualIdentityPrompt();

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis);

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 4)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato solicitado.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(75, 'Procesando resultado...');
    const validation = parseAndValidateVisualIdentity(response.content);
    if (validation.ok === false) {
      throw new AiValidationError(
        `El ADN Visual no es válido: ${formatVisualIdentityError(validation.error)}`
      );
    }

    onProgress?.(100, 'ADN Visual completado');
    return validation.visualIdentity;
  }

  /**
   * Generate an English image-generation prompt for a single cover angle.
   *
   * Loads `skill-06-covers-prompt.md`, resolves all context variables (product,
   * market insight, visual identity, asset hook, cover angle, previous
   * composition styles), forwards up to four reference images, and returns the
   * raw English prompt. The result is stored in `item.generatedPrompt`.
   *
   * This is a text-only call: it does NOT invoke an image provider.
   */
  async generateCoverPrompt(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    item: LaunchStageItem,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<string> {
    onProgress?.(5, 'Cargando prompt de cover...');
    const promptTemplate = await loadCoverPrompt();

    onProgress?.(15, 'Enviando solicitud...');
    const userPrompt = this.fillItemPrompt(promptTemplate, launch, analysis, item);

    const images = this.prepareReferenceImages(analysis);

    onProgress?.(40, 'Esperando respuesta...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé EXCLUSIVAMENTE en inglés con el prompt de imagen solicitado. Sin saludos, sin markdown, sin explicaciones.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(100, 'Prompt de cover generado');
    const prompt = response.content;
    item.generatedPrompt = prompt;
    return prompt;
  }

  /**
   * Generate copy JSON and an English image-generation prompt for a single
   * landing page section.
   *
   * First call: loads `skill-06-landing-copy.md` and returns a JSON object
   * with `headline`, `bullets`, `price` and `cta`. The raw JSON is stored in
   * `item.generatedJson`.
   *
   * Second call: loads `skill-06-landing-prompt.md`, injects the generated
   * JSON, and produces an English image prompt. The prompt is stored in
   * `item.generatedPrompt`.
   *
   * Both calls forward up to four reference images. No image provider is called.
   */
  async generateLandingSectionText(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    item: LaunchStageItem,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<{ json: string; prompt: string }> {
    // Step 1: copy JSON
    onProgress?.(5, 'Cargando prompt de copy...');
    const copyTemplate = await loadLandingCopyPrompt();

    onProgress?.(15, 'Generando copy...');
    const copyUserPrompt = this.fillItemPrompt(copyTemplate, launch, analysis, item);
    const images = this.prepareReferenceImages(analysis);

    const copyRequest: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé EXCLUSIVAMENTE un objeto JSON válido con el copy solicitado. Sin saludos, sin markdown, sin explicaciones.',
      userPrompt: copyUserPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    onProgress?.(40, 'Esperando copy...');
    const copyResponse = await this.provider.generate(copyRequest);
    const generatedJson = copyResponse.content;
    item.generatedJson = generatedJson;

    // Step 2: visual prompt from JSON
    onProgress?.(50, 'Cargando prompt visual...');
    const visualTemplate = await loadLandingVisualPrompt();

    onProgress?.(60, 'Generando prompt visual...');
    const visualUserPrompt = this.fillItemPrompt(visualTemplate, launch, analysis, item, {
      generatedJson,
    });

    const visualRequest: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé EXCLUSIVAMENTE en inglés con el prompt de imagen solicitado. Sin saludos, sin markdown, sin explicaciones.',
      userPrompt: visualUserPrompt,
      images: images.length > 0 ? images : undefined,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 4096,
      thinking: { level: 'high' },
    };

    onProgress?.(80, 'Esperando prompt visual...');
    const visualResponse = await this.provider.generate(visualRequest);
    const prompt = visualResponse.content;
    item.generatedPrompt = prompt;

    onProgress?.(100, 'Prompt de landing generado');
    return { json: generatedJson, prompt };
  }

  private buildItemInstruction(stage: LaunchAiStage, item: LaunchStageItem): string {
    switch (stage) {
      case 'mercado':
        return `Generá el reporte para el item: "${item.description}".`;
      case 'assets':
        return `Generá ÚNICAMENTE el ángulo "${item.description}". Incluí Scene, Sample Context y Guión. No generes otros ángulos ni la sección de música.`;
      case 'copy':
        return `Generá ÚNICAMENTE el copy para el ángulo "${item.description}". Devolvé las secciones Meta y TikTok. No generes otros ángulos.`;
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
    // Include them in all stages except naming and copy, which are text-only.
    return stage === 'mercado' || stage === 'covers' || stage === 'landing' || stage === 'assets';
  }

  private buildAssetsContext(launch: ProductLaunch): Record<string, { hook?: string; rationale?: string }> {
    if (!launch.stages) return {};
    const assetsStage = launch.stages.find((s) => s.type === 'assets');
    if (!assetsStage) return {};

    const angleKeyByTitle: Record<string, string> = {
      [normalizeTitle('Beneficio Específico')]: 'benefit',
      [normalizeTitle('Testimonio')]: 'testimonio',
      [normalizeTitle('Emocional')]: 'emocional',
      [normalizeTitle('Comparación')]: 'comparacion',
      [normalizeTitle('Validación')]: 'validacion',
    };

    const angles: Record<string, { hook?: string; rationale?: string }> = {};
    for (const item of assetsStage.items) {
      const key = angleKeyByTitle[normalizeTitle(item.description)];
      if (!key) continue;
      angles[key] = {
        hook: item.hook || '',
        rationale: item.rationale || '',
      };
    }
    return { angles };
  }

  private extractCoverAngle(item: LaunchStageItem): { angle: string; assetKey: string } | null {
    const normalized = normalizeTitle(item.description);
    const angleKeyByTitle: Record<string, string> = {
      [normalizeTitle('Beneficio Específico')]: 'Beneficio Específico',
      [normalizeTitle('Testimonio')]: 'Testimonio',
      [normalizeTitle('Emocional')]: 'Emocional',
      [normalizeTitle('Comparación')]: 'Comparación',
      [normalizeTitle('Validación')]: 'Validación',
    };

    for (const [key, angle] of Object.entries(angleKeyByTitle)) {
      if (normalized === key || normalized.includes(key)) {
        const assetKeyMap: Record<string, string> = {
          [normalizeTitle('Beneficio Específico')]: 'benefit',
          [normalizeTitle('Testimonio')]: 'testimonio',
          [normalizeTitle('Emocional')]: 'emocional',
          [normalizeTitle('Comparación')]: 'comparacion',
          [normalizeTitle('Validación')]: 'validacion',
        };
        return { angle, assetKey: assetKeyMap[key] };
      }
    }
    return null;
  }

  private buildPreviousCompositionStyle(launch: ProductLaunch, currentItem: LaunchStageItem): string {
    const coversStage = launch.stages?.find((s) => s.type === 'covers');
    if (!coversStage) return '';

    const seen = new Set<string>();
    for (const item of coversStage.items) {
      if (item.id === currentItem.id) continue;
      const match = item.aiContent?.match(/\*\*Estilo de composición:\*\*\s*([A-E])/i);
      if (match) {
        seen.add(match[1].toUpperCase());
      }
    }
    return Array.from(seen).join(', ');
  }

  private buildItemContext(
    item: LaunchStageItem,
    launch: ProductLaunch
  ): Record<string, unknown> {
    const coverInfo = this.extractCoverAngle(item);
    const coverAngle = coverInfo?.angle ?? item.description;
    const assetKey = coverInfo?.assetKey ?? 'benefit';
    const assets = this.buildAssetsContext(launch);
    const angleHook =
      (assets.angles?.[assetKey as keyof typeof assets.angles] as { hook?: string } | undefined)
        ?.hook ?? '';

    return {
      coverAngle,
      coverHook: angleHook,
      sectionDescription: item.description,
      previousCompositionStyle: this.buildPreviousCompositionStyle(launch, item),
    };
  }

  private fillItemPrompt(
    template: string,
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    item: LaunchStageItem,
    extras?: Record<string, unknown>
  ): string {
    const baseContext = this.buildBaseContext(launch, analysis);
    const itemContext = this.buildItemContext(item, launch);
    return new PromptVariableResolver().resolve(template, {
      ...baseContext,
      ...itemContext,
      ...extras,
    });
  }

  private buildBaseContext(launch: ProductLaunch, analysis: Partial<Analysis>): Record<string, unknown> {
    return {
      analysis,
      launch,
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
      competitorPrice: formatCOP(analysis.competitorPrice),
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
      marketAngle: launch.marketInsight?.marketAngle || launch.marketInsight?.sellingAngle || '',
      verdict: launch.marketInsight?.verdict || '',
      visualIdentity: launch.visualIdentity,
      productDescription: analysis.devDescription || analysis.productName || '',
      adScript: analysis.sellingAngle || '',
      referenceImages: analysis.referenceImages?.length ? '[Imágenes de referencia adjuntas]' : '',
      assets: this.buildAssetsContext(launch),
    };
  }

  private prepareReferenceImages(
    analysis: Partial<Analysis>,
    limit = 4
  ): ReturnType<typeof ImageFormatAdapter.fromDataUrl>[] {
    return (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, limit)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));
  }

  private fillPrompt(
    template: string,
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    stage?: LaunchAiStage
  ): string {
    let result = new PromptVariableResolver().resolve(
      template,
      this.buildBaseContext(launch, analysis)
    );

    if (stage === 'covers') {
      result = fillCoversPrompt(result, analysis, launch.marketInsight, launch);
    }

    return result;
  }

  /**
   * Generate the full unified studio in a single AI call.
   *
   * Asks the model to think before responding, forces JSON output, then
   * validates the response against the `UnifiedStudio` schema. Throws
   * `AiValidationError` (the natural loud-fail hook in the domain) when
   * the response cannot be parsed or fails any schema check, so callers
   * can surface a clear message and offer a retry.
   */
  async generateStudio(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<UnifiedStudio> {
    onProgress?.(5, 'Cargando prompt maestro...');
    const promptTemplate = await loadStudioPrompt();

    onProgress?.(15, 'Inyectando contexto del producto...');
    const userPrompt = this.fillPrompt(promptTemplate, launch, analysis);

    const images = (analysis.referenceImages ?? [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'))
      .slice(0, 4)
      .map((img) => ImageFormatAdapter.fromDataUrl(img));

    onProgress?.(40, 'Pidiendo a la IA que piense y devuelva el estudio...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Devolvé EXCLUSIVAMENTE un objeto JSON válido que cumpla el schema del estudio unificado. Sin prosa, sin markdown, sin saludos ni despedidas. Si falta información, inferí conservadora.',
      userPrompt,
      images: images.length > 0 ? images : undefined,
      temperature: 0.4,
      maxTokens: 16000,
      responseFormat: 'json',
      thinking: { level: 'high', includeThoughts: true },
    };

    const response = await this.provider.generate(request);

    onProgress?.(85, 'Validando estructura JSON...');
    const validation = parseAndValidateStudio(response.content);
    if (validation.ok === false) {
      throw new AiValidationError(
        `El modelo no devolvió un estudio válido: ${formatStudioError(validation.error)}`
      );
    }

    onProgress?.(100, 'Estudio completo generado');
    return validation.studio;
  }

  /**
   * Regenerate a single piece of the studio (one asset angle, one cover, or
   * one landing section) without re-running the whole study. Cheaper than
   * `generateStudio` (single small JSON, no thinking) and preserves the rest
   * of the launch state.
   *
   * Returns the validated patch in a discriminated union ready for
   * `applyStudioPatch`. Throws `AiValidationError` if the model returns
   * something that does not match the shape of the requested piece type.
   */
  async regeneratePiece(
    launch: ProductLaunch,
    analysis: Partial<Analysis>,
    piece: { type: StudioPieceType; index: number },
    onProgress?: (subProgress: number, message: string) => void
  ): Promise<StudioPiecePatch> {
    if (!launch.studio) {
      throw new AiValidationError(
        'No hay estudio generado todavía. Generá el estudio completo antes de regenerar una pieza.'
      );
    }
    const current = currentPieceOf(launch.studio, piece.type, piece.index);
    if (current === null) {
      throw new AiValidationError(
        `La pieza ${piece.type}[${piece.index}] no existe en el estudio actual.`
      );
    }

    onProgress?.(15, 'Construyendo contexto puntual...');
    const userPrompt = this.buildPiecePrompt(
      piece.type,
      piece.index,
      current,
      launch,
      analysis
    );

    onProgress?.(45, 'Pidiendo a la IA que regenere solo esta pieza...');

    const request: AiRequest = {
      systemPrompt:
        'Sos el Sistema Maestro de Ventas. Devolvé EXCLUSIVAMENTE un objeto JSON válido con SOLO la pieza que te piden regenerar. Sin prosa, sin markdown, sin saludos. Mantené el mismo `angle` o `section` que ya tiene la pieza original.',
      userPrompt,
      model: 'gemini-3.1-pro-preview',
      temperature: 0.7,
      maxTokens: 1024,
      responseFormat: 'json',
      thinking: { level: 'high' },
    };

    const response = await this.provider.generate(request);

    onProgress?.(80, 'Validando patch...');
    const validation = parseAndValidatePiecePatch(piece.type, response.content);
    if (validation.ok === false) {
      throw new AiValidationError(
        `El modelo no devolvió un patch válido: ${formatStudioError(validation.error)}`
      );
    }

    onProgress?.(100, 'Pieza regenerada');
    return {
      type: piece.type,
      index: piece.index,
      patch: validation.patch,
    } as StudioPiecePatch;
  }

  /**
   * Build a short, focused prompt that asks the model to rewrite ONE piece
   * of the studio. Includes just enough context (product + chosen name +
   * chosen promise + the current piece) to make a coherent change.
   */
  private buildPiecePrompt(
    type: StudioPieceType,
    index: number,
    current: unknown,
    launch: ProductLaunch,
    analysis: Partial<Analysis>
  ): string {
    const ctx = [
      '## Contexto del producto',
      `Nombre: ${analysis.productName ?? launch.productName ?? ''}`,
      `Descripción: ${analysis.devDescription ?? ''}`,
      `Ángulo de venta: ${analysis.sellingAngle ?? ''}`,
      `Nombre elegido: ${launch.chosenName ?? ''}`,
      `Promesa elegida: ${launch.chosenPromise ?? ''}`,
      '',
    ];

    const typeLabel =
      type === 'asset'
        ? 'un ángulo de assets creativos (voz en off)'
        : type === 'cover'
        ? 'un cover de anuncio (imagen con titular)'
        : 'una sección de landing page (copy + visual)';

    const pieceJson = JSON.stringify(current, null, 2);

    return [
      ...ctx,
      `## Tarea`,
      `Regenerá SOLO esta pieza del estudio: ${typeLabel}, posición [${index}].`,
      '',
      '## Pieza actual (lo que ya tenemos)',
      '```json',
      pieceJson,
      '```',
      '',
      '## Output esperado',
      'Devolvé EXCLUSIVAMENTE un objeto JSON válido con la pieza mejorada,',
      `manteniendo el mismo identificador (${identifierFieldOf(type)}).`,
      'Sin prosa, sin markdown, sin saludos, sin despedidas.',
    ].join('\n');
  }
}

/** Read the current piece of the studio at a given type and index, or null. */
function currentPieceOf(
  studio: UnifiedStudio,
  type: StudioPieceType,
  index: number
): unknown {
  if (type === 'asset') return studio.assets[index] ?? null;
  if (type === 'cover') return studio.covers[index] ?? null;
  return studio.landing[index] ?? null;
}

/** The discriminant field name of each piece type (used in the prompt). */
function identifierFieldOf(type: StudioPieceType): string {
  if (type === 'asset') return 'angle';
  if (type === 'cover') return 'angle';
  return 'section';
}

/** Human-readable error message from a studio validation failure. */
function formatStudioError(error: StudioValidationError): string {
  switch (error.kind) {
    case 'not_an_object':
      return 'la respuesta no es un objeto JSON';
    case 'parse_error':
      return `JSON inválido (${error.message})`;
    case 'unsupported_schema_version':
      return `schemaVersion ${error.got} no soportado (se esperaba 1)`;
    case 'missing_field':
      return `falta el campo "${error.path}"`;
    case 'wrong_type':
      return `tipo incorrecto en "${error.path}": se esperaba ${error.expected}, se recibió ${error.got}`;
    case 'empty_string':
      return `string vacío en "${error.path}"`;
    case 'invalid_enum':
      return `valor "${error.value}" no permitido en "${error.path}" (válidos: ${error.allowed.join(', ')})`;
    case 'wrong_length':
      return `longitud incorrecta en "${error.path}": ${error.got}${error.max !== undefined ? ` (máx ${error.max})` : ''}`;
    case 'wrong_count':
      return `cantidad incorrecta en "${error.path}": ${error.got} (esperado ${error.expected})`;
    default: {
      const _exhaustive: never = error;
      return 'error desconocido';
    }
  }
}
