import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LaunchAiService } from './LaunchAiService';
import { Analysis, ProductLaunch, LaunchAiStage, LaunchStageItem } from '@/types';
import { AiProvider } from '@/domain/ai/ports/AiProvider';

describe('LaunchAiService', () => {
  const mockProvider: AiProvider = {
    id: 'mock',
    name: 'Mock Provider',
    generate: vi.fn()
  };

  const launch = {
    productName: 'LáserTrack',
    store: 'Mi Tienda',
    country: 'Colombia'
  } as ProductLaunch;

  const analysis: Partial<Analysis> = {
    productName: 'LáserTrack',
    devDescription: 'Guía láser para costura',
    devReviews: 'Excelente producto',
    sellingAngle: 'Cose recto sin esfuerzo',
    offerType: '2x1',
    offerDetails: 'Lleva dos paga una',
    sellPrice: 129900,
    keywords: 'láser, costura',
    needFulfilled: 'Coser derecho'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => {
      console.log('fetch url', url, typeof url);
      if (url.includes('covers-generic')) {
        return {
          ok: true,
          text: async () =>
            '{{productName}}\n{{productDescription}}\n{{adScript}}\n{{referenceImages}}'
        };
      }
      if (url.includes('naming-promise')) {
        return {
          ok: true,
          text: async () =>
            '{{productName}}\n{{devDescription}}\n{{sellingAngle}}\n{{offerType}}\n{{keywords}}\n{{needFulfilled}}\n{{country}}'
        };
      }
      return {
        ok: true,
        text: async () =>
          '{{productName}} - {{devDescription}} - {{sellingAngle}} - {{offerType}}'
      };
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('fillPrompt', () => {
    it('reemplaza variables del template', () => {
      const service = new LaunchAiService(mockProvider);
      const template =
        'Producto: {{productName}}\nDesc: {{devDescription}}\nÁngulo: {{sellingAngle}}\nOferta: {{offerType}}';

      const filled = (service as any).fillPrompt(template, launch, analysis);

      expect(filled).toContain('Producto: LáserTrack');
      expect(filled).toContain('Desc: Guía láser para costura');
      expect(filled).toContain('Ángulo: Cose recto sin esfuerzo');
      expect(filled).toContain('Oferta: 2x1');
    });

    it('aplica fillCoversPrompt para la etapa covers', () => {
      const service = new LaunchAiService(mockProvider);
      const template = 'Desc: {{productDescription}}\nGuión: {{adScript}}';

      const filled = (service as any).fillPrompt(
        template,
        launch,
        analysis,
        'covers' as LaunchAiStage
      );

      expect(filled).toContain('Desc: Guía láser para costura');
      expect(filled).toContain('Guión: Cose recto sin esfuerzo');
    });
  });

  describe('generateStage', () => {
    it('debug loadPrompt covers', async () => {
      const { loadPrompt } = await import('./promptLoaders');
      const text = await loadPrompt('covers');
      console.log('loaded covers template:', text);
      expect(text).toContain('{{referenceImages}}');
    });

    it('llama al provider con el request correcto', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'Respuesta generada'
      });

      const service = new LaunchAiService(mockProvider);
      const result = await service.generateStage('mercado', launch, analysis);

      expect(result).toBe('Respuesta generada');
      expect(mockProvider.generate).toHaveBeenCalledTimes(1);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('Guía láser para costura');
      expect(request.temperature).toBe(0.7);
      expect(request.maxTokens).toBe(4096);
    });

    it('rellena el prompt de covers y adjunta imágenes de referencia', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'Cover generado'
      });

      const service = new LaunchAiService(mockProvider);
      const analysisWithImages: Partial<Analysis> = {
        ...analysis,
        referenceImages: ['data:image/png;base64,abc123']
      };

      const result = await service.generateStage(
        'covers',
        launch,
        analysisWithImages
      );

      expect(result).toBe('Cover generado');
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('Cose recto sin esfuerzo');
      expect(request.images).toHaveLength(1);
      expect(request.images[0]).toMatchObject({
        type: 'base64',
        mimeType: 'image/png',
        data: 'abc123'
      });
    });

    it('rellena el prompt de naming con variables de brief', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '1. LaserTrack™ - Cose recto sin esfuerzo'
      });

      const service = new LaunchAiService(mockProvider);
      const result = await service.generateStage('naming', launch, analysis);

      expect(result).toBe('1. LaserTrack™ - Cose recto sin esfuerzo');
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('Guía láser para costura');
      expect(request.userPrompt).toContain('láser, costura');
      expect(request.userPrompt).toContain('Coser derecho');
      expect(request.userPrompt).toContain('Colombia');
    });
  });

  describe('generateAll', () => {
    it('genera naming primero y luego las demás etapas', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ content: 'naming result' })
        .mockResolvedValueOnce({ content: 'mercado result' })
        .mockResolvedValueOnce({ content: 'assets result' })
        .mockResolvedValueOnce({ content: 'covers result' })
        .mockResolvedValueOnce({ content: 'landing result' });

      const service = new LaunchAiService(mockProvider);
      const results = await service.generateAll(launch, analysis);

      expect(results.naming).toBe('naming result');
      expect(results.mercado).toBe('mercado result');
      expect(results.assets).toBe('assets result');
      expect(results.covers).toBe('covers result');
      expect(results.landing).toBe('landing result');
      expect(mockProvider.generate).toHaveBeenCalledTimes(5);
    });
  });

  describe('generateStageItem', () => {
    it('appends an item-scoping instruction for assets', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'Ángulo generado'
      });

      const service = new LaunchAiService(mockProvider);
      const item: LaunchStageItem = {
        id: 'item-1',
        description: 'Ángulo de Beneficio Específico',
        completed: false
      };

      const result = await service.generateStageItem(
        'assets',
        item,
        launch,
        analysis
      );

      expect(result).toBe('Ángulo generado');
      expect(mockProvider.generate).toHaveBeenCalledTimes(1);
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('Ángulo de Beneficio Específico');
      expect(request.userPrompt).toContain('ÚNICAMENTE el ángulo');
      expect(request.userPrompt).toContain('No generes otros ángulos');
    });

    it('appends an item-scoping instruction for mercado', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'Reporte generado'
      });

      const service = new LaunchAiService(mockProvider);
      const item: LaunchStageItem = {
        id: 'item-m',
        description: 'Estudio de Mercado',
        completed: false
      };

      const result = await service.generateStageItem(
        'mercado',
        item,
        launch,
        analysis
      );

      expect(result).toBe('Reporte generado');
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('Estudio de Mercado');
      expect(request.userPrompt).toContain('Generá el reporte para el item');
    });
  });
});
