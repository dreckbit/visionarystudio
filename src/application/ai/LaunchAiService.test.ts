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
            'Producto: {{productName}}\nNombre elegido: {{chosenName}}\nPromesa elegida: {{chosenPromise}}\nDolor: {{painPoint}}\nÁngulo de mercado: {{marketAngle}}\nAvatar: {{buyerAvatar}}\nMiedos: {{fears}}\nObjeciones: {{objections}}\nVeredicto: {{verdict}}\nReferencias: {{referenceImages}}'
        };
      }
      if (url.includes('naming-promise')) {
        return {
          ok: true,
          text: async () =>
            '{{productName}}\n{{devDescription}}\n{{sellingAngle}}\n{{offerType}}\n{{keywords}}\n{{needFulfilled}}\n{{country}}'
        };
      }
      if (url.includes('studio-completo')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nDesc: {{devDescription}}\nPaís: {{country}}\nNombre: {{chosenName}}'
        };
      }
      if (url.includes('assets-creativos')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nNombre elegido: {{chosenName}}\nPromesa elegida: {{chosenPromise}}\nDolor: {{painPoint}}\nÁngulo de mercado: {{marketAngle}}\nResultado soñado: {{dreamOutcome}}'
        };
      }
      if (url.includes('ad-copy')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nPrecio: {{sellPrice}}\nOferta: {{offerDetails}}\nNombre: {{chosenName}}\nPromesa: {{chosenPromise}}\nAvatar: {{buyerAvatar}}\nÁngulo: {{marketAngle}}\nGanchos:\n- Beneficio: {{assets.angles.benefit.hook}}\n- Testimonio: {{assets.angles.testimonio.hook}}\n- Emocional: {{assets.angles.emocional.hook}}\n- Comparación: {{assets.angles.comparacion.hook}}\n- Validación: {{assets.angles.validacion.hook}}'
        };
      }
      if (url.includes('landing-page')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nNombre elegido: {{chosenName}}\nPromesa elegida: {{chosenPromise}}\nDolor: {{painPoint}}\nÁngulo de mercado: {{marketAngle}}\nResultado soñado: {{dreamOutcome}}\nAvatar: {{buyerAvatar}}\nMiedos: {{fears}}\nObjeciones: {{objections}}\nVeredicto: {{verdict}}'
        };
      }
      if (url.includes('skill-03-adn-visual')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nDescripción: {{productDescription}}\nPrecio: {{sellPrice}}\nKeywords: {{keywords}}\nDolor: {{painPoint}}\nAvatar: {{buyerAvatar}}\nEstrato: {{buyerStrata}}\nÁngulo: {{marketAngle}}\nNombre elegido: {{chosenName}}\nReferencias: {{referenceImages}}'
        };
      }
      if (url.includes('skill-06-covers-prompt')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nÁngulo: {{coverAngle}}\nHook: {{coverHook}}\nEstilo previo: {{previousCompositionStyle}}\nPaleta: {{visualIdentity.palette.primary}}\nNombre: {{chosenName}}\nAvatar: {{buyerAvatar}}\nReferencias: {{referenceImages}}'
        };
      }
      if (url.includes('skill-06-landing-copy')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nSección: {{sectionDescription}}\nNombre: {{chosenName}}\nPromesa: {{chosenPromise}}\nDolor: {{painPoint}}\nAvatar: {{buyerAvatar}}\nPaleta: {{visualIdentity.palette.primary}}\nReferencias: {{referenceImages}}'
        };
      }
      if (url.includes('skill-06-landing-prompt')) {
        return {
          ok: true,
          text: async () =>
            'Producto: {{productName}}\nSección: {{sectionDescription}}\nCopy: {{generatedJson}}\nPaleta: {{visualIdentity.palette.primary}}\nReferencias: {{referenceImages}}'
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

    it('loads the copy prompt', async () => {
      const { loadPrompt } = await import('./promptLoaders');
      const text = await loadPrompt('copy');
      expect(text).toContain('{{productName}}');
      expect(text).toContain('{{chosenName}}');
      expect(text).toContain('{{chosenPromise}}');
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
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'low' });
      expect(request.maxTokens).toBe(12000);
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
    it('genera naming primero y luego las demás etapas incluyendo copy', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ content: 'naming result' })
        .mockResolvedValueOnce({ content: 'mercado result' })
        .mockResolvedValueOnce({ content: 'assets result' })
        .mockResolvedValueOnce({ content: 'copy result' })
        .mockResolvedValueOnce({ content: 'covers result' })
        .mockResolvedValueOnce({ content: 'landing result' });

      const service = new LaunchAiService(mockProvider);
      const results = await service.generateAll(launch, analysis);

      expect(results.naming).toBe('naming result');
      expect(results.mercado).toBe('mercado result');
      expect(results.assets).toBe('assets result');
      expect(results.copy).toBe('copy result');
      expect(results.covers).toBe('covers result');
      expect(results.landing).toBe('landing result');
      expect(mockProvider.generate).toHaveBeenCalledTimes(6);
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

    it('appends an item-scoping instruction for copy', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'Copy generado'
      });

      const service = new LaunchAiService(mockProvider);
      const item: LaunchStageItem = {
        id: 'item-copy',
        description: 'Emocional',
        completed: false
      };

      const result = await service.generateStageItem(
        'copy',
        item,
        launch,
        analysis
      );

      expect(result).toBe('Copy generado');
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('Emocional');
      expect(request.userPrompt).toContain('ÚNICAMENTE el copy');
      expect(request.images).toBeUndefined();
    });
  });

  describe('generateMarketStudy', () => {
    const marketReport = `### 🕵️‍♂️ REPORTE DE INTELIGENCIA DE MERCADO

#### 🧠 1. DETECCIÓN DE LA DEMANDA
- **El Dolor:**
  - **Frustración:** Coser torcido arruina la prenda.
- **La Solución Real:**
  - **Paz mental:** Acabado profesional en cada costura.
---
#### 👤 2. BUYER PERSONA
- **Avatar:** Madre costurera amateur, 35-50
- **Estrato:** 3
- **Jerga:** "pilas", "chévere"
- **Miedos:** Que no sirva, que sea caro
- **Objeciones:** Es caro, no sé usarlo
---
#### 🎯 3. VEREDICTO
- **Estado:** Viable
- **Ángulo:** No vendas una plancha, vende tiempo de calidad con tu familia
`;

    it('loads the mercado prompt and calls the provider with gemini-3.1-pro-preview at 0.7', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: marketReport
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateMarketStudy(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'low' });
      expect(request.maxTokens).toBe(12000);
      expect(request.images?.length ?? 0).toBeLessThanOrEqual(2);
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('Guía láser para costura');
    });

    it('parses and returns content plus MarketInsight with marketAngle', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: marketReport
      });

      const service = new LaunchAiService(mockProvider);
      const result = await service.generateMarketStudy(launch, analysis);

      expect(result.content).toBe(marketReport);
      expect(result.insight.marketAngle).toBe(
        'No vendas una plancha, vende tiempo de calidad con tu familia'
      );
      expect(result.insight.sellingAngle).toBe(result.insight.marketAngle);
      expect(result.insight.painPoint).toContain('Frustración');
      expect(result.insight.dreamOutcome).toContain('Paz mental');
      expect(result.insight.buyerAvatar).toBe('Madre costurera amateur, 35-50');
      expect(result.insight.verdict).toBe('Viable');
    });

    it('parses a JSON market study response when the model returns JSON', async () => {
      const marketJson = JSON.stringify({
        painPoint: 'Coser torcido arruina la prenda',
        dreamOutcome: 'Acabado profesional en cada costura',
        buyerAvatar: 'Madre costurera amateur, 35-50',
        buyerStrata: '3',
        localSlang: '"pilas", "chévere"',
        fears: 'Que no sirva, que sea caro',
        objections: 'Es caro, no sé usarlo',
        marketAngle: 'Ahorrá tiempo en cada costura',
        verdict: 'Viable'
      });
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: marketJson
      });

      const service = new LaunchAiService(mockProvider);
      const result = await service.generateMarketStudy(launch, analysis);

      expect(result.content).toBe(marketJson);
      expect(result.insight.marketAngle).toBe('Ahorrá tiempo en cada costura');
      expect(result.insight.sellingAngle).toBe(result.insight.marketAngle);
      expect(result.insight.painPoint).toContain('Coser torcido');
      expect(result.insight.verdict).toBe('Viable');
    });

    it('throws AiValidationError when marketAngle is missing', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: `### Reporte
**Estado:** Viable
No hay ángulo aquí.`
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateMarketStudy(launch, analysis)).rejects.toThrow(
        /El resultado de mercado no es válido: marketAngle/
      );
    });

    it('throws AiValidationError when the report is empty', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: ''
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateMarketStudy(launch, analysis)).rejects.toThrow(
        /El resultado de mercado no es válido/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: marketReport
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateMarketStudy(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/)
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });

    it('propagates provider errors without modification', async () => {
      const providerError = new Error('network down');
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockRejectedValue(providerError);

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateMarketStudy(launch, analysis)).rejects.toBe(
        providerError
      );
    });
  });

  describe('generateNaming', () => {
    const namingReport = `1. LaserTrack Pro™ - Cose recto sin esfuerzo
2. SewGuide™ - Líneas perfectas desde la primera costura
3. StitchLaser™ - Olvidate de las costuras torcidas
4. ProAlign™ - Guía tu costura con precisión
5. TrueStitch™ - Costuras rectas sin complicaciones`;

    it('loads the naming prompt and calls the provider with gemini-3.1-pro-preview at 0.7', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: namingReport
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateNaming(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'high' });
      expect(request.userPrompt).toContain('LáserTrack');
    });

    it('parses and returns exactly five naming options', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: namingReport
      });

      const service = new LaunchAiService(mockProvider);
      const options = await service.generateNaming(launch, analysis);

      expect(options).toHaveLength(5);
      expect(options[0]).toEqual({
        name: 'LaserTrack Pro™',
        promise: 'Cose recto sin esfuerzo',
        rationale: ''
      });
      expect(options[4]).toEqual({
        name: 'TrueStitch™',
        promise: 'Costuras rectas sin complicaciones',
        rationale: ''
      });
    });

    it('throws AiValidationError when there are fewer than five options', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '1. One™ - Promesa uno\n2. Two™ - Promesa dos'
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateNaming(launch, analysis)).rejects.toThrow(
        /El resultado de naming no es válido: count/
      );
    });

    it('throws AiValidationError when a promise exceeds seven words', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: `1. One™ - Promesa con demasiadas palabras para ser aceptada hoy
2. Two™ - Promesa dos
3. Three™ - Promesa tres
4. Four™ - Promesa cuatro
5. Five™ - Promesa cinco`
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateNaming(launch, analysis)).rejects.toThrow(
        /El resultado de naming no es válido: options\[0\]\.promise/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: namingReport
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateNaming(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/)
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });
  });

  describe('generateAssets', () => {
    const assetsReport = `### 🎬 Ángulo de Beneficio Específico
## Scene
Producto en mano, fondo blanco.

## Sample Context
Tono premium.

## Guión
[intrigue] ¿Cansado?

### 🎬 Ángulo Emocional
## Scene
Cliente feliz.

## Sample Context
Tono cálido.

## Guión
[emotion] Funcionó.`;

    it('loads the assets prompt and calls the provider with gemini-3.1-pro-preview at 0.7', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: assetsReport
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateAssets(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'high' });
    });

    it('fills chosenName, chosenPromise and marketInsight variables in the prompt', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: assetsReport
      });

      const service = new LaunchAiService(mockProvider);
      const launchWithChoices = {
        ...launch,
        chosenName: 'LáserTrack Pro',
        chosenPromise: 'Cose recto sin esfuerzo',
        marketInsight: {
          painPoint: 'Coser torcido arruina la prenda',
          dreamOutcome: 'Acabado profesional en cada costura',
          marketAngle: 'No vendas una plancha, vende tiempo de calidad con tu familia'
        }
      };
      await service.generateAssets(launchWithChoices as ProductLaunch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack Pro');
      expect(request.userPrompt).toContain('Cose recto sin esfuerzo');
      expect(request.userPrompt).toContain('Coser torcido arruina la prenda');
      expect(request.userPrompt).toContain('Acabado profesional en cada costura');
      expect(request.userPrompt).toContain(
        'No vendas una plancha, vende tiempo de calidad con tu familia'
      );
    });

    it('parses the response into LaunchStageItem[] with scene, sampleContext and script', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: assetsReport
      });

      const service = new LaunchAiService(mockProvider);
      const items = await service.generateAssets(launch, analysis);

      expect(items).toHaveLength(2);
      expect(items[0].description).toContain('Beneficio Específico');
      expect(items[0].scene).toContain('Producto en mano');
      expect(items[0].sampleContext).toContain('Tono premium');
      expect(items[0].script).toContain('[intrigue]');
      expect(items[1].description).toContain('Emocional');
    });

    it('throws AiValidationError when the response produces no items', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: ''
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateAssets(launch, analysis)).rejects.toThrow(
        /El resultado de assets no es válido/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: assetsReport
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateAssets(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/)
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });
  });

  describe('generateCopy', () => {
    const copyReport = `### 📝 Copy - Beneficio Específico

**Meta:**
Beneficio meta copy.

**TikTok:**
Beneficio tiktok copy.

### 📝 Copy - Emocional

**Meta:**
Emocional meta copy.

**TikTok:**
Emocional tiktok copy.

### 📝 Copy - Comparación

**Meta:**
Comparación meta copy.

**TikTok:**
Comparación tiktok copy.

### 📝 Copy - Validación

**Meta:**
Validación meta copy.

**TikTok:**
Validación tiktok copy.

### 📝 Copy - Testimonio

**Meta:**
Testimonio meta copy.

**TikTok:**
Testimonio tiktok copy.`;

    it('loads the copy prompt and calls the provider with gemini-3.1-pro-preview at 0.7', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: copyReport
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateCopy(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'high' });
      expect(request.maxTokens).toBe(4096);
      expect(request.images).toBeUndefined();
      expect(request.userPrompt).toContain('LáserTrack');
      expect(request.userPrompt).toContain('129.900 COP');
      expect(request.userPrompt).toContain('Lleva dos paga una');
    });

    it('parses the response into 5 LaunchStageItem with metaCopy and tiktokCopy', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: copyReport
      });

      const service = new LaunchAiService(mockProvider);
      const items = await service.generateCopy(launch, analysis);

      expect(items).toHaveLength(5);
      expect(items[0].description).toBe('Beneficio Específico');
      expect(items[0].metaCopy).toContain('Beneficio meta copy');
      expect(items[0].tiktokCopy).toContain('Beneficio tiktok copy');
      expect(items[4].description).toBe('Testimonio');
    });

    it('throws AiValidationError when the response produces no items', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: ''
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateCopy(launch, analysis)).rejects.toThrow(
        /El resultado de copy no es válido/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: copyReport
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateCopy(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/)
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });

    it('parses a JSON copy response into primaryText, headline, cta, visualHook and caption', async () => {
      const copyJson = JSON.stringify({
        adCopy: {
          meta: {
            beneficio: { primary_text: 'Beneficio primary text.', headline: 'Beneficio headline.', cta: 'Comprar ahora' },
            testimonio: { primary_text: 'Testimonio primary text.', headline: 'Testimonio headline.', cta: 'Ver más' },
            emocional: { primary_text: 'Emocional primary text.', headline: 'Emocional headline.', cta: 'Descubrí más' },
            comparacion: { primary_text: 'Comparación primary text.', headline: 'Comparación headline.', cta: 'Comparar' },
            validacion: { primary_text: 'Validación primary text.', headline: 'Validación headline.', cta: 'Confiar' }
          },
          tiktok: {
            beneficio: { caption: 'Caption de beneficio.', hook_visual: 'Hook visual de beneficio.' },
            testimonio: { caption: 'Caption de testimonio.', hook_visual: 'Hook visual de testimonio.' },
            emocional: { caption: 'Caption emocional.', hook_visual: 'Hook visual emocional.' },
            comparacion: { caption: 'Caption comparación.', hook_visual: 'Hook visual comparación.' },
            validacion: { caption: 'Caption validación.', hook_visual: 'Hook visual validación.' }
          }
        }
      });
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: copyJson
      });

      const service = new LaunchAiService(mockProvider);
      const items = await service.generateCopy(launch, analysis);

      expect(items).toHaveLength(5);
      expect(items[0].description).toBe('Beneficio Específico');
      expect(items[0].primaryText).toBe('Beneficio primary text.');
      expect(items[0].headline).toBe('Beneficio headline.');
      expect(items[0].cta).toBe('Comprar ahora');
      expect(items[0].visualHook).toBe('Hook visual de beneficio.');
      expect(items[0].caption).toBe('Caption de beneficio.');
      expect(items[0].metaCopy).toBe('Beneficio primary text.');
      expect(items[0].tiktokCopy).toBe('Caption de beneficio.');
    });

    it('injects approved asset hooks into the copy prompt via assets.angles.*.hook', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: copyReport
      });

      const launchWithAssets = {
        ...launch,
        stages: [
          {
            id: 's-assets',
            type: 'assets',
            name: 'Assets',
            order: 2,
            items: [
              { id: 'a1', description: 'Beneficio Específico', completed: false, hook: 'Resultado visible en días', rationale: 'Transformación concreta' },
              { id: 'a2', description: 'Testimonio', completed: false, hook: 'Yo también lo dudé', rationale: 'Prueba social' },
              { id: 'a3', description: 'Emocional', completed: false, hook: 'Paz mental al coser', rationale: 'Calma' },
              { id: 'a4', description: 'Comparación', completed: false, hook: 'Antes y ahora', rationale: 'Contraste' },
              { id: 'a5', description: 'Validación', completed: false, hook: 'Más de 5 mil lo usan', rationale: 'Autoridad' }
            ],
            completed: false
          }
        ]
      };

      const service = new LaunchAiService(mockProvider);
      await service.generateCopy(launchWithAssets as ProductLaunch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('Resultado visible en días');
      expect(request.userPrompt).toContain('Yo también lo dudé');
      expect(request.userPrompt).toContain('Paz mental al coser');
      expect(request.userPrompt).toContain('Antes y ahora');
      expect(request.userPrompt).toContain('Más de 5 mil lo usan');
    });
  });

  describe('generateLanding', () => {
    const landingReport = `### 🎯 1. ABOVE THE FOLD
- **Titular principal:** LáserTrack Pro te da costuras rectas
- **Visual sugerido:** producto en uso

---

### 💥 2. AGITACIÓN DEL DOLOR
- **Titular:** ¿Cansado de costuras torcidas?
- **Visual sugerido:** before

---

### ✅ 3. SOLUCIÓN + DEMOSTRACIÓN
- **Beneficio 1:** Costuras rectas sin esfuerzo
- **Visual sugerido:** GIF demostrativo

---

### 🏆 4. AUTORIDAD TÉCNICA
- **Característica:** guía láser → precisión
- **Visual sugerido:** infografía

---

### 📊 5. TABLA COMPARATIVA
| Característica | Alternativas | Nuestro Producto |
| Costuras | ❌ torcidas | ✅ rectas |

---

### 💬 6. PRUEBA SOCIAL
- **Testimonio 1:** Me encantó
- **Visual sugerido:** WhatsApp

---

### 🔒 7. CIERRE + FAQ + CTA
- **CTA final:** Paga en Casa
- **FAQ 1:** ¿Llega rápido?
`;

    it('loads the landing prompt and calls the provider with gemini-3.1-pro-preview at 0.7', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: landingReport
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateLanding(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'high' });
    });

    it('fills chosenName, chosenPromise and marketInsight variables in the prompt', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: landingReport
      });

      const service = new LaunchAiService(mockProvider);
      const launchWithChoices = {
        ...launch,
        chosenName: 'LáserTrack Pro',
        chosenPromise: 'Cose recto sin esfuerzo',
        marketInsight: {
          painPoint: 'Coser torcido arruina la prenda',
          dreamOutcome: 'Acabado profesional en cada costura',
          marketAngle: 'No vendas una plancha, vende tiempo de calidad con tu familia',
          buyerAvatar: 'Madre costurera amateur',
          fears: 'Que no sirva',
          objections: 'Es caro',
          verdict: 'Viable'
        }
      };
      await service.generateLanding(launchWithChoices as ProductLaunch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack Pro');
      expect(request.userPrompt).toContain('Cose recto sin esfuerzo');
      expect(request.userPrompt).toContain('Coser torcido arruina la prenda');
      expect(request.userPrompt).toContain('Acabado profesional en cada costura');
      expect(request.userPrompt).toContain(
        'No vendas una plancha, vende tiempo de calidad con tu familia'
      );
      expect(request.userPrompt).toContain('Madre costurera amateur');
      expect(request.userPrompt).toContain('Que no sirva');
      expect(request.userPrompt).toContain('Es caro');
      expect(request.userPrompt).toContain('Viable');
    });

    it('parses the response into LaunchStageItem[] with at least 2 sections', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: landingReport
      });

      const service = new LaunchAiService(mockProvider);
      const items = await service.generateLanding(launch, analysis);

      expect(items.length).toBeGreaterThanOrEqual(2);
      expect(items[0].description).toContain('ABOVE THE FOLD');
      expect(items[1].description).toContain('AGITACIÓN');
      expect(items.every(i => i.source === 'ai')).toBe(true);
    });

    it('throws AiValidationError when the response has fewer than 2 sections', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '### 🎯 1. ABOVE THE FOLD\nSolo una sección.'
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateLanding(launch, analysis)).rejects.toThrow(
        /El resultado de landing no es válido/
      );
    });

    it('throws AiValidationError when the response is empty', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: ''
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateLanding(launch, analysis)).rejects.toThrow(
        /El resultado de landing no es válido/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: landingReport
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateLanding(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/)
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });
  });

  describe('generateCovers', () => {
    const coversReport = `### 🖼️ Cover - Beneficio Específico

**Gatillo elegido:** Curiosidad
**Estilo de composición:** A
**Titular sugerido:** Cose recto ya

**Prompt para generar la imagen (ES):**
Primer plano de guía láser acoplada a máquina de coser, luz cálida lateral, manos sobre tela, fondo negro con texto amarillo arriba.

**Prompt para generar la imagen (EN):**
Close-up of laser guide attached to a sewing machine, warm side light, hands on fabric, black background with yellow text at the top.

---

### 🖼️ Cover - Testimonio

**Gatillo elegido:** Prueba social
**Estilo de composición:** E
**Titular sugerido:** Clientas felices

**Prompt para generar la imagen (ES):**
Mujer sonriendo mostrando su costura recta, ambiente hogareño, luz natural suave.

**Prompt para generar la imagen (EN):**
Woman smiling showing her straight sewing, cozy home setting, soft natural light.

---

### 🖼️ Cover - Emocional

**Gatillo elegido:** Transformación
**Estilo de composición:** C
**Titular sugerido:** Paz al coser

**Prompt para generar la imagen (ES):**
Mujer respirando tranquila frente a máquina de coser, iluminación cálida.

**Prompt para generar la imagen (EN):**
Woman breathing calmly in front of sewing machine, warm lighting.

---

### 🖼️ Cover - Comparación

**Gatillo elegido:** Contraste
**Estilo de composición:** E
**Titular sugerido:** Antes y ahora

**Prompt para generar la imagen (ES):**
División vertical: costura torcida a la izquierda, recta a la derecha.

**Prompt para generar la imagen (EN):**
Vertical split: crooked seam on the left, straight seam on the right.

---

### 🖼️ Cover - Validación

**Gatillo elegido:** Autoridad
**Estilo de composición:** B
**Titular sugerido:** Más de 5 mil

**Prompt para generar la imagen (ES):**
Badge dorado junto a guía láser, estrellas de review flotando.

**Prompt para generar la imagen (EN):**
Golden badge next to laser guide, floating review stars.`;

    it('loads the covers prompt and calls the provider with gemini-3.1-pro-preview at 0.7', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: coversReport
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateCovers(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'high' });
    });

    it('fills chosenName, chosenPromise, marketInsight and marketAngle variables in the prompt', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: coversReport
      });

      const service = new LaunchAiService(mockProvider);
      const launchWithChoices = {
        ...launch,
        chosenName: 'LáserTrack Pro',
        chosenPromise: 'Cose recto sin esfuerzo',
        marketInsight: {
          painPoint: 'Coser torcido arruina la prenda',
          dreamOutcome: 'Acabado profesional en cada costura',
          marketAngle: 'No vendas una plancha, vende tiempo de calidad con tu familia',
          buyerAvatar: 'Madre costurera amateur',
          fears: 'Que no sirva',
          objections: 'Es caro',
          verdict: 'Viable'
        }
      };
      await service.generateCovers(launchWithChoices as ProductLaunch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack Pro');
      expect(request.userPrompt).toContain('Cose recto sin esfuerzo');
      expect(request.userPrompt).toContain(
        'No vendas una plancha, vende tiempo de calidad con tu familia'
      );
      expect(request.userPrompt).toContain('Madre costurera amateur');
    });

    it('forwards up to 4 reference images', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: coversReport
      });

      const service = new LaunchAiService(mockProvider);
      const analysisWithImages: Partial<Analysis> = {
        ...analysis,
        referenceImages: [
          'data:image/png;base64,one',
          'data:image/jpeg;base64,two',
          'data:image/webp;base64,three',
          'data:image/png;base64,four',
          'data:image/png;base64,five',
          'not-an-image'
        ]
      };

      await service.generateCovers(launch, analysisWithImages);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.images).toHaveLength(4);
      expect(request.images.map((img: { data: string }) => img.data)).toEqual([
        'one', 'two', 'three', 'four'
      ]);
    });

    it('parses the response into 5 bilingual cover specs', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: coversReport
      });

      const service = new LaunchAiService(mockProvider);
      const covers = await service.generateCovers(launch, analysis);

      expect(covers).toHaveLength(5);
      expect(covers[0].angle).toBe('Beneficio Específico');
      expect(covers[0].headline).toBe('Cose recto ya');
      expect(covers[0].imagePrompt).toContain('Primer plano de guía láser');
      expect(covers[0].imagePromptEn).toContain('Close-up of laser guide');
      expect(covers[4].angle).toBe('Validación');
      expect(covers[4].imagePromptEn).toContain('Golden badge');
    });

    it('throws AiValidationError when fewer than 5 covers are returned', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '### 🖼️ Cover - Beneficio Específico\n**Titular sugerido:** Solo uno'
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateCovers(launch, analysis)).rejects.toThrow(
        /El resultado de covers no es válido: count/
      );
    });

    it('throws AiValidationError when a headline exceeds 5 words', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: coversReport.replace('Cose recto ya', 'Cose recto ya con muchas palabras')
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateCovers(launch, analysis)).rejects.toThrow(
        /El resultado de covers no es válido: covers\[0\]\.headline/
      );
    });

    it('throws AiValidationError when imagePromptEn is missing', async () => {
      const missingEn = coversReport.replace(
        '**Prompt para generar la imagen (EN):**\nClose-up of laser guide attached to a sewing machine, warm side light, hands on fabric, black background with yellow text at the top.',
        ''
      );
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: missingEn
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateCovers(launch, analysis)).rejects.toThrow(
        /El resultado de covers no es válido/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: coversReport
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateCovers(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/)
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });

    it('propagates provider errors without modification', async () => {
      const providerError = new Error('network down');
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockRejectedValue(providerError);

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateCovers(launch, analysis)).rejects.toBe(providerError);
    });
  });

  describe('generateStudio', () => {
    /** Build a fully valid studio JSON for the provider to return. */
    function buildStudioJson(): string {
      return JSON.stringify({
        schemaVersion: 1,
        product: {
          name: 'LáserTrack',
          chosenName: 'LáserTrack Pro',
          chosenPromise: 'Cose recto sin esfuerzo'
        },
        market: {
          painPoint: 'Coser torcido arruina la prenda',
          dreamOutcome: 'Acabado profesional en cada costura',
          buyerAvatar: 'Madre costurera amateur, 35-50',
          strata: 'Estratos 3 y 4',
          localSlang: ['pilas', 'chévere'],
          fears: ['Que no sirva', 'Que sea caro'],
          objections: ['Es caro', 'No sé usarlo'],
          marketAngle: 'Ahorra tiempo y frustration',
          verdict: 'Viable'
        },
        assets: [
          { angle: 'Beneficio Específico', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Emocional', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Comparación', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Validación', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Testimonio', scene: 'a', sampleContext: 'b', script: 'c' }
        ],
        covers: [
          { angle: 'Beneficio Específico', trigger: 't', composition: 'A', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Emocional', trigger: 't', composition: 'B', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Comparación', trigger: 't', composition: 'C', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Validación', trigger: 't', composition: 'D', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Testimonio', trigger: 't', composition: 'E', headline: 'uno dos', imagePrompt: 'p' }
        ],
        adCopy: [
          { angle: 'Beneficio Específico', metaCopy: 'm1', tiktokCopy: 't1' },
          { angle: 'Emocional', metaCopy: 'm2', tiktokCopy: 't2' },
          { angle: 'Comparación', metaCopy: 'm3', tiktokCopy: 't3' },
          { angle: 'Validación', metaCopy: 'm4', tiktokCopy: 't4' },
          { angle: 'Testimonio', metaCopy: 'm5', tiktokCopy: 't5' }
        ],
        landing: [
          { section: 'Above the Fold', copy: 'c', visualSuggestion: 'v' },
          { section: 'Agitación del Dolor', copy: 'c', visualSuggestion: 'v' },
          { section: 'Solución + Demostración', copy: 'c', visualSuggestion: 'v' },
          { section: 'Autoridad Técnica', copy: 'c', visualSuggestion: 'v' },
          { section: 'Tabla Comparativa', copy: 'c', visualSuggestion: 'v' },
          { section: 'Prueba Social', copy: 'c', visualSuggestion: 'v' },
          { section: 'Cierre + FAQ + CTA', copy: 'c', visualSuggestion: 'v' }
        ]
      });
    }

    /** Build a launch that already has a studio (so regeneratePiece has a baseline). */
    function buildLaunchWithStudio() {
      return {
        ...launch,
        studio: JSON.parse(buildStudioJson()),
      };
    }

    it('calls the provider with JSON mode, thinking and the right temperature', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: buildStudioJson()
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateStudio(launch, analysis);

      expect(mockProvider.generate).toHaveBeenCalledTimes(1);
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];

      expect(request.responseFormat).toBe('json');
      expect(request.thinking).toEqual({
        level: 'high',
        includeThoughts: true
      });
      expect(request.temperature).toBe(0.4);
      expect(request.maxTokens).toBe(16000);
      expect(request.systemPrompt).toContain('JSON válido');
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
    });

    it('fills the master prompt with the product context', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: buildStudioJson()
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateStudio(launch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('Producto: LáserTrack');
      expect(request.userPrompt).toContain('Desc: Guía láser para costura');
      expect(request.userPrompt).toContain('País: Colombia');
    });

    it('forwards up to 4 reference images as base64 parts', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: buildStudioJson()
      });

      const analysisWithImages: Partial<Analysis> = {
        ...analysis,
        referenceImages: [
          'data:image/png;base64,aaa',
          'data:image/jpeg;base64,bbb',
          'not-a-data-url',
          'data:image/webp;base64,ccc',
          'data:image/png;base64,ddd'
        ]
      };

      const service = new LaunchAiService(mockProvider);
      await service.generateStudio(launch, analysisWithImages);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.images).toHaveLength(4);
      expect(request.images[0]).toMatchObject({
        type: 'base64',
        mimeType: 'image/png',
        data: 'aaa'
      });
    });

    it('returns a parsed UnifiedStudio when the model returns valid JSON', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: buildStudioJson()
      });

      const service = new LaunchAiService(mockProvider);
      const studio = await service.generateStudio(launch, analysis);

      expect(studio.schemaVersion).toBe(1);
      expect(studio.product.chosenName).toBe('LáserTrack Pro');
      expect(studio.covers).toHaveLength(5);
      expect(studio.landing).toHaveLength(7);
    });

    it('throws AiValidationError when the model returns invalid JSON', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '{ not valid json'
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateStudio(launch, analysis)).rejects.toThrow(
        /El modelo no devolvi[oó] un estudio v[aá]lido/
      );
    });

    it('throws AiValidationError when the JSON does not match the schema', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        // schemaVersion wrong, covers array has only 2 items
        content: JSON.stringify({
          schemaVersion: 99,
          product: { name: 'x', chosenName: 'y', chosenPromise: 'z' },
          market: {
            painPoint: 'a', dreamOutcome: 'a', buyerAvatar: 'a', strata: 'a',
            localSlang: ['a'], fears: ['a'], objections: ['a'],
            marketAngle: 'a', verdict: 'a'
          },
          assets: [],
          covers: [],
          landing: []
        })
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateStudio(launch, analysis)).rejects.toThrow(
        /schemaVersion 99/
      );
    });

    it('emits progress events at every stage of the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: buildStudioJson()
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateStudio(launch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt maestro/),
          expect.stringMatching(/Inyectando contexto/),
          expect.stringMatching(/piense/),
          expect.stringMatching(/Validando estructura/),
          expect.stringMatching(/Estudio completo generado/)
        ])
      );
      // 100% at the end
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });

    it('propagates provider errors without modification', async () => {
      const providerError = new Error('network down');
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockRejectedValue(
        providerError
      );

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateStudio(launch, analysis)).rejects.toBe(
        providerError
      );
    });
  });

  describe('regeneratePiece', () => {
    /** Build a fully valid studio JSON. */
    function buildStudioJson() {
      return JSON.stringify({
        schemaVersion: 1,
        product: {
          name: 'LáserTrack',
          chosenName: 'LáserTrack Pro',
          chosenPromise: 'Cose recto sin esfuerzo'
        },
        market: {
          painPoint: 'Coser torcido arruina la prenda',
          dreamOutcome: 'Acabado profesional en cada costura',
          buyerAvatar: 'Madre costurera amateur, 35-50',
          strata: 'Estratos 3 y 4',
          localSlang: ['pilas', 'chévere'],
          fears: ['Que no sirva', 'Que sea caro'],
          objections: ['Es caro', 'No sé usarlo'],
          marketAngle: 'Ahorra tiempo y frustration',
          verdict: 'Viable'
        },
        assets: [
          { angle: 'Beneficio Específico', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Emocional', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Comparación', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Validación', scene: 'a', sampleContext: 'b', script: 'c' },
          { angle: 'Testimonio', scene: 'a', sampleContext: 'b', script: 'c' }
        ],
        covers: [
          { angle: 'Beneficio Específico', trigger: 't', composition: 'A', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Emocional', trigger: 't', composition: 'B', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Comparación', trigger: 't', composition: 'C', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Validación', trigger: 't', composition: 'D', headline: 'uno dos', imagePrompt: 'p' },
          { angle: 'Testimonio', trigger: 't', composition: 'E', headline: 'uno dos', imagePrompt: 'p' }
        ],
        adCopy: [
          { angle: 'Beneficio Específico', metaCopy: 'm1', tiktokCopy: 't1' },
          { angle: 'Emocional', metaCopy: 'm2', tiktokCopy: 't2' },
          { angle: 'Comparación', metaCopy: 'm3', tiktokCopy: 't3' },
          { angle: 'Validación', metaCopy: 'm4', tiktokCopy: 't4' },
          { angle: 'Testimonio', metaCopy: 'm5', tiktokCopy: 't5' }
        ],
        landing: [
          { section: 'Above the Fold', copy: 'c', visualSuggestion: 'v' },
          { section: 'Agitación del Dolor', copy: 'c', visualSuggestion: 'v' },
          { section: 'Solución + Demostración', copy: 'c', visualSuggestion: 'v' },
          { section: 'Autoridad Técnica', copy: 'c', visualSuggestion: 'v' },
          { section: 'Tabla Comparativa', copy: 'c', visualSuggestion: 'v' },
          { section: 'Prueba Social', copy: 'c', visualSuggestion: 'v' },
          { section: 'Cierre + FAQ + CTA', copy: 'c', visualSuggestion: 'v' }
        ]
      });
    }

    it('throws when launch.studio is undefined', async () => {
      const service = new LaunchAiService(mockProvider);
      await expect(
        service.regeneratePiece(launch, analysis, { type: 'cover', index: 0 })
      ).rejects.toThrow(/No hay estudio generado/);
    });

    it('throws when the index is out of range', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      const service = new LaunchAiService(mockProvider);
      await expect(
        service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 99 })
      ).rejects.toThrow(/no existe/);
    });

    it('calls the provider with JSON mode, gemini-3.1-pro-preview and temperature 0.7', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify({
          angle: 'Beneficio Específico',
          trigger: 't',
          composition: 'A',
          headline: 'uno dos',
          imagePrompt: 'nueva imagen'
        })
      });

      const service = new LaunchAiService(mockProvider);
      await service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 0 });

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.responseFormat).toBe('json');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.thinking).toEqual({ level: 'high' });
      expect(request.thinking).toEqual({ level: 'high' });
      expect(request.maxTokens).toBe(1024);
    });

    it('includes the chosen name and promise in the user prompt', async () => {
      const launchWithStudio = {
        ...launch,
        chosenName: 'LáserTrack Pro',
        chosenPromise: 'Cose recto',
        studio: JSON.parse(buildStudioJson())
      };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify({
          angle: 'Beneficio Específico',
          trigger: 't',
          composition: 'A',
          headline: 'uno dos',
          imagePrompt: 'nueva imagen'
        })
      });

      const service = new LaunchAiService(mockProvider);
      await service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 0 });

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock
        .calls[0][0];
      expect(request.userPrompt).toContain('LáserTrack Pro');
      expect(request.userPrompt).toContain('Cose recto');
      expect(request.userPrompt).toContain('Beneficio Específico');
    });

    it('returns a validated cover patch', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify({
          angle: 'Emocional',
          trigger: 'Familia renovada',
          composition: 'B',
          headline: 'Momentos juntos',
          imagePrompt: 'Familia sonriendo'
        })
      });

      const service = new LaunchAiService(mockProvider);
      const patch = await service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 1 });

      expect(patch.type).toBe('cover');
      if (patch.type === 'cover') {
        expect(patch.index).toBe(1);
        expect(patch.patch.headline).toBe('Momentos juntos');
        expect(patch.patch.composition).toBe('B');
      }
    });

    it('returns a validated asset patch', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify({
          angle: 'Testimonio',
          scene: 'Cliente real contando su historia',
          sampleContext: 'Tono emotivo',
          script: '[corte] me cambió la vida [fin]'
        })
      });

      const service = new LaunchAiService(mockProvider);
      const patch = await service.regeneratePiece(launchWithStudio, analysis, { type: 'asset', index: 4 });

      expect(patch.type).toBe('asset');
      if (patch.type === 'asset') {
        expect(patch.index).toBe(4);
        expect(patch.patch.angle).toBe('Testimonio');
        expect(patch.patch.script).toContain('me cambió la vida');
      }
    });

    it('returns a validated landing patch', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify({
          section: 'Cierre + FAQ + CTA',
          copy: 'CTA renovado con urgencia',
          visualSuggestion: 'Botón rojo de compra'
        })
      });

      const service = new LaunchAiService(mockProvider);
      const patch = await service.regeneratePiece(launchWithStudio, analysis, { type: 'landing', index: 6 });

      expect(patch.type).toBe('landing');
      if (patch.type === 'landing') {
        expect(patch.index).toBe(6);
        expect(patch.patch.copy).toBe('CTA renovado con urgencia');
      }
    });

    it('throws AiValidationError when the JSON does not match the piece shape', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify({
          // missing imagePrompt, wrong composition
          angle: 'Emocional',
          trigger: 't',
          composition: 'Z',
          headline: 'uno dos tres cuatro cinco seis'
        })
      });

      const service = new LaunchAiService(mockProvider);
      await expect(
        service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 0 })
      ).rejects.toThrow(/patch válido/);
    });

    it('throws AiValidationError on malformed JSON', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '{ broken'
      });

      const service = new LaunchAiService(mockProvider);
      await expect(
        service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 0 })
      ).rejects.toThrow(/patch válido/);
    });

    it('propagates provider errors', async () => {
      const launchWithStudio = { ...launch, studio: JSON.parse(buildStudioJson()) };
      const providerError = new Error('network down');
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockRejectedValue(providerError);

      const service = new LaunchAiService(mockProvider);
      await expect(
        service.regeneratePiece(launchWithStudio, analysis, { type: 'cover', index: 0 })
      ).rejects.toBe(providerError);
    });
  });

  describe('generateVisualIdentity', () => {
    const visualIdentityJson = {
      visualIdentity: {
        palette: {
          primary: '#1E40AF',
          secondary: '#3B82F6',
          accent: '#F59E0B',
          text: '#111827',
        },
        typography: {
          display: 'Montserrat',
          body: 'Inter',
        },
        style: 'Premium minimalista',
        visualAvatar: 'Guía láser metálica sobre tela azul marino, luz cálida lateral, fondo limpio.',
      },
    };

    const launchWithChoices = {
      ...launch,
      chosenName: 'LáserTrack Pro',
      chosenPromise: 'Cose recto sin esfuerzo',
      marketInsight: {
        painPoint: 'Coser torcido arruina la prenda',
        dreamOutcome: 'Acabado profesional en cada costura',
        marketAngle: 'No vendas una plancha, vende tiempo de calidad con tu familia',
        buyerAvatar: 'Madre costurera amateur, 35-50',
        buyerStrata: 'Estrato 3',
      },
    };

    it('loads the ADN Visual prompt and calls the provider with gemini-3.1-pro-preview', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify(visualIdentityJson),
      });

      const service = new LaunchAiService(mockProvider);
      await service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(request.systemPrompt).toContain('Arquitecto de Ventas');
      expect(request.model).toBe('gemini-3.1-pro-preview');
      expect(request.temperature).toBe(0.7);
      expect(request.userPrompt).toContain('LáserTrack Pro');
      expect(request.userPrompt).toContain('Coser torcido arruina la prenda');
      expect(request.userPrompt).not.toContain('{{chosenName}}');
    });

    it('forwards up to 4 reference images', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify(visualIdentityJson),
      });

      const service = new LaunchAiService(mockProvider);
      const analysisWithImages: Partial<Analysis> = {
        ...analysis,
        referenceImages: [
          'data:image/png;base64,one',
          'data:image/jpeg;base64,two',
          'data:image/webp;base64,three',
          'data:image/png;base64,four',
          'data:image/png;base64,five',
        ],
      };

      await service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysisWithImages);

      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(request.images).toHaveLength(4);
      expect(request.images.map((img: { data: string }) => img.data)).toEqual(['one', 'two', 'three', 'four']);
    });

    it('parses and returns a validated VisualIdentity', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify(visualIdentityJson),
      });

      const service = new LaunchAiService(mockProvider);
      const result = await service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis);

      expect(result.palette.primary).toBe('#1E40AF');
      expect(result.palette.accent).toBe('#F59E0B');
      expect(result.typography.display).toBe('Montserrat');
      expect(result.style).toBe('Premium minimalista');
      expect(result.visualAvatar).toContain('Guía láser');
    });

    it('throws AiValidationError when the model returns invalid JSON', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: '{ broken',
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis)).rejects.toThrow(
        /ADN Visual no es válido/
      );
    });

    it('throws AiValidationError when a color is missing', async () => {
      const invalid = {
        visualIdentity: {
          palette: {
            primary: '#1E40AF',
            secondary: '#3B82F6',
            accent: '#F59E0B',
          },
          typography: { display: 'Montserrat', body: 'Inter' },
          style: 'Premium',
          visualAvatar: 'Avatar.',
        },
      };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify(invalid),
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis)).rejects.toThrow(
        /ADN Visual no es válido/
      );
    });

    it('throws AiValidationError when the style has more than 3 words', async () => {
      const invalid = {
        visualIdentity: {
          palette: {
            primary: '#1E40AF',
            secondary: '#3B82F6',
            accent: '#F59E0B',
            text: '#111827',
          },
          typography: { display: 'Montserrat', body: 'Inter' },
          style: 'Premium minimalista con muchas palabras',
          visualAvatar: 'Avatar.',
        },
      };
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify(invalid),
      });

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis)).rejects.toThrow(
        /ADN Visual no es válido/
      );
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: JSON.stringify(visualIdentityJson),
      });

      const service = new LaunchAiService(mockProvider);
      const onProgress = vi.fn();
      await service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Procesando resultado/),
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });

    it('propagates provider errors without modification', async () => {
      const providerError = new Error('network down');
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockRejectedValue(providerError);

      const service = new LaunchAiService(mockProvider);
      await expect(service.generateVisualIdentity(launchWithChoices as ProductLaunch, analysis)).rejects.toBe(
        providerError
      );
    });
  });

  describe('generateCoverPrompt', () => {
    it('loads the prompt, forwards context + images, returns and stores the prompt', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'English cover prompt generated'
      });

      const service = new LaunchAiService(mockProvider);
      const launchWithAssetsAndIdentity = {
        ...launch,
        chosenName: 'LáserTrack Pro',
        chosenPromise: 'Cose recto sin esfuerzo',
        marketInsight: {
          painPoint: 'Coser torcido arruina la prenda',
          dreamOutcome: 'Acabado profesional en cada costura',
          marketAngle: 'No vendas una plancha, vende tiempo de calidad con tu familia',
          buyerAvatar: 'Madre costurera amateur',
        },
        visualIdentity: {
          palette: { primary: '#1E40AF', secondary: '#3B82F6', accent: '#F59E0B', text: '#111827' },
          typography: { display: 'Montserrat', body: 'Inter' },
          style: 'Premium minimalista',
          visualAvatar: 'Guía láser metálica sobre tela azul marino.',
        },
        stages: [
          {
            id: 's-assets',
            type: 'assets',
            name: 'Assets',
            order: 2,
            items: [
              { id: 'a1', description: 'Beneficio Específico', completed: false, hook: 'Resultado visible en días', rationale: 'Transformación concreta' },
              { id: 'a2', description: 'Testimonio', completed: false, hook: 'Yo también lo dudé', rationale: 'Prueba social' },
            ],
            completed: false,
          }
        ]
      };
      const analysisWithImages: Partial<Analysis> = {
        ...analysis,
        referenceImages: ['data:image/png;base64,abc123']
      };
      const item: LaunchStageItem = { id: 'c1', description: 'Cover - Beneficio Específico', completed: false };

      const prompt = await service.generateCoverPrompt(
        launchWithAssetsAndIdentity as ProductLaunch,
        analysisWithImages,
        item
      );

      expect(prompt).toBe('English cover prompt generated');
      expect(item.generatedPrompt).toBe('English cover prompt generated');
      expect(mockProvider.generate).toHaveBeenCalledTimes(1);
      const request = (mockProvider.generate as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(request.images).toHaveLength(1);
      expect(request.images[0]).toMatchObject({ type: 'base64', mimeType: 'image/png', data: 'abc123' });
      expect(request.userPrompt).toContain('LáserTrack Pro');
      expect(request.userPrompt).toContain('Beneficio Específico');
      expect(request.userPrompt).toContain('Resultado visible en días');
      expect(request.userPrompt).toContain('#1E40AF');
      expect(request.userPrompt).toContain('Madre costurera amateur');
      expect(request.userPrompt).not.toContain('{{coverAngle}}');
      expect(request.userPrompt).not.toContain('{{coverHook}}');
    });

    it('emits progress events during the call', async () => {
      (mockProvider.generate as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'English cover prompt generated'
      });

      const service = new LaunchAiService(mockProvider);
      const item: LaunchStageItem = { id: 'c1', description: 'Cover - Beneficio Específico', completed: false };
      const onProgress = vi.fn();
      await service.generateCoverPrompt(launch as ProductLaunch, analysis, item, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt/),
          expect.stringMatching(/Enviando solicitud/),
          expect.stringMatching(/Esperando respuesta/),
          expect.stringMatching(/Prompt de cover generado/),
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });
  });

  describe('generateLandingSectionText', () => {
    it('generates JSON copy, then a visual prompt, and stores both on the item', async () => {
      const copyJson = JSON.stringify({
        headline: 'LáserTrack Pro te da costuras rectas',
        bullets: ['Bullet 1', 'Bullet 2'],
        price: '129.900 COP',
        cta: 'Comprar ahora'
      });
      (mockProvider.generate as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ content: copyJson })
        .mockResolvedValueOnce({ content: 'English landing image prompt' });

      const service = new LaunchAiService(mockProvider);
      const launchWithIdentity = {
        ...launch,
        chosenName: 'LáserTrack Pro',
        chosenPromise: 'Cose recto sin esfuerzo',
        marketInsight: {
          painPoint: 'Coser torcido',
          dreamOutcome: 'Costuras rectas',
          buyerAvatar: 'Madre costurera',
          marketAngle: 'Vende confort'
        },
        visualIdentity: {
          palette: { primary: '#1E40AF', secondary: '#3B82F6', accent: '#F59E0B', text: '#111827' },
          typography: { display: 'Montserrat', body: 'Inter' },
          style: 'Premium minimalista',
          visualAvatar: 'Guía láser metálica.',
        }
      };
      const analysisWithImages: Partial<Analysis> = {
        ...analysis,
        referenceImages: ['data:image/png;base64,abc123']
      };
      const item: LaunchStageItem = { id: 'l1', description: 'Above the Fold', completed: false };

      const result = await service.generateLandingSectionText(
        launchWithIdentity as ProductLaunch,
        analysisWithImages,
        item
      );

      expect(result.json).toBe(copyJson);
      expect(result.prompt).toBe('English landing image prompt');
      expect(item.generatedJson).toBe(copyJson);
      expect(item.generatedPrompt).toBe('English landing image prompt');
      expect(mockProvider.generate).toHaveBeenCalledTimes(2);

      const copyRequest = (mockProvider.generate as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(copyRequest.userPrompt).toContain('Above the Fold');
      expect(copyRequest.userPrompt).toContain('LáserTrack Pro');
      expect(copyRequest.userPrompt).toContain('#1E40AF');
      expect(copyRequest.images).toHaveLength(1);

      const visualRequest = (mockProvider.generate as ReturnType<typeof vi.fn>).mock.calls[1][0];
      expect(visualRequest.userPrompt).toContain(copyJson);
      expect(visualRequest.userPrompt).toContain('Above the Fold');
      expect(visualRequest.userPrompt).toContain('#1E40AF');
      expect(visualRequest.images).toHaveLength(1);
    });

    it('emits progress events for both calls', async () => {
      const copyJson = JSON.stringify({ headline: 'H', bullets: ['B'], price: '', cta: 'C' });
      (mockProvider.generate as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ content: copyJson })
        .mockResolvedValueOnce({ content: 'English landing image prompt' });

      const service = new LaunchAiService(mockProvider);
      const item: LaunchStageItem = { id: 'l1', description: 'Above the Fold', completed: false };
      const onProgress = vi.fn();
      await service.generateLandingSectionText(launch as ProductLaunch, analysis, item, onProgress);

      const messages = onProgress.mock.calls.map((c) => c[1]);
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Cargando prompt de copy/),
          expect.stringMatching(/Generando copy/),
          expect.stringMatching(/Cargando prompt visual/),
          expect.stringMatching(/Generando prompt visual/),
          expect.stringMatching(/Prompt de landing generado/),
        ])
      );
      const lastCall = onProgress.mock.calls[onProgress.mock.calls.length - 1];
      expect(lastCall[0]).toBe(100);
    });
  });
});
