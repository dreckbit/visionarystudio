import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Download, Check, X, Image as ImageIcon, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import CustomSelect from '../../../components/CustomSelect';
import { ImageGenerationService, ImageGenerationProgress } from '../../../application/ai-image/ImageGenerationService';
import { ImageEffort, AspectRatio } from '../../../domain/ai-image/models/AiImageRequest';
import { LaunchStageItem, Analysis, LaunchAiStage, MarketInsight } from '../../../types';

interface ImageGenResult {
  itemId: string;
  prompt: string;
  imageDataUrl: string;
}

interface ImageGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'single' | 'batch';
  items: LaunchStageItem[];
  stage: LaunchAiStage;
  analysis: Partial<Analysis> | null;
  marketInsight?: MarketInsight;
  chosenName?: string;
  chosenPromise?: string;
  imageService: ImageGenerationService;
  onConfirm: (results: ImageGenResult[]) => Promise<void>;
}

const EFFORT_OPTIONS = [
  { value: 'low', label: 'Baja (1K - rápida)' },
  { value: 'medium', label: 'Media (2K)' },
  { value: 'high', label: 'Alta (4K - mejor calidad)' },
];

const ASPECT_OPTIONS = [
  { value: '4:5', label: '4:5 (Cover)' },
  { value: '1:1', label: '1:1 (Cuadrado)' },
  { value: '16:9', label: '16:9 (Landscape)' },
  { value: '9:16', label: '9:16 (Story)' },
];

export const COMPOSITION_STYLE_OPTIONS = [
  { value: '', label: 'Libre (según prompt)' },
  { value: 'A', label: 'A - Split Screen' },
  { value: 'B', label: 'B - Producto Héroe' },
  { value: 'C', label: 'C - Emocional' },
  { value: 'D', label: 'D - Minimalista Extremo' },
  { value: 'E', label: 'E - Antes/Después' },
];

function extractImagePrompt(aiContent: string): string | null {
  // The cover prompt should include a "Prompt para generar la imagen:" block.
  // We extract only that block so Gemini/ChatGPT Image receives a clean,
  // visual-only prompt instead of the full strategic section.
  const match = aiContent.match(/\*\*Prompt para generar la imagen:\*\*\s*\n([\s\S]*?)(?=\n---|\n### |\n\n## |$)/i);
  return match?.[1]?.trim() || null;
}

function extractVisualSuggestion(aiContent: string): string | null {
  // Landing sections include "Visual sugerido:" lines. Extract the visual
  // prompt so the image generator receives only image-related instructions.
  const match = aiContent.match(/\*\*Visual sugerido:\*\*\s*\[?([^\]\n]+)\]?/i);
  return match?.[1]?.trim() || null;
}

function buildProductContext(
  analysis: Partial<Analysis>,
  marketInsight?: MarketInsight,
  chosenName?: string,
  chosenPromise?: string
): string {
  const parts: string[] = [];
  if (chosenName) parts.push(`Nombre elegido: ${chosenName}`);
  if (chosenPromise) parts.push(`Promesa: ${chosenPromise}`);
  if (analysis.productName) parts.push(`Producto: ${analysis.productName}`);
  if (analysis.devDescription) parts.push(`Descripción: ${analysis.devDescription}`);
  if (analysis.needFulfilled) parts.push(`Necesidad que resuelve: ${analysis.needFulfilled}`);
  if (analysis.keywords) parts.push(`Palabras clave: ${analysis.keywords}`);
  if (analysis.offerType) parts.push(`Oferta: ${analysis.offerType}`);
  if (analysis.offerDetails) parts.push(`Detalles de oferta: ${analysis.offerDetails}`);
  if (analysis.country) parts.push(`País: ${analysis.country}`);

  if (marketInsight) {
    if (marketInsight.painPoint) parts.push(`Dolor del cliente: ${marketInsight.painPoint}`);
    if (marketInsight.dreamOutcome) parts.push(`Resultado soñado: ${marketInsight.dreamOutcome}`);
    if (marketInsight.buyerAvatar) parts.push(`Avatar del comprador: ${marketInsight.buyerAvatar}`);
    if (marketInsight.buyerStrata) parts.push(`Estrato: ${marketInsight.buyerStrata}`);
    if (marketInsight.localSlang) parts.push(`Jerga local: ${marketInsight.localSlang}`);
    if (marketInsight.fears) parts.push(`Miedos: ${marketInsight.fears}`);
    if (marketInsight.objections) parts.push(`Objeciones: ${marketInsight.objections}`);
    if (marketInsight.sellingAngle) parts.push(`Ángulo de venta: ${marketInsight.sellingAngle}`);
    if (marketInsight.verdict) parts.push(`Veredicto de mercado: ${marketInsight.verdict}`);
  }

  return parts.join('. ');
}

function getCompositionStylePrefix(style: string): string {
  const styleLabels: Record<string, string> = {
    A: 'SPLIT SCREEN: mitad superior titular, mitad inferior producto con fondo contrastante.',
    B: 'PRODUCTO HÉROE: producto centrado gigante, titular flotando arriba con fondo degradado.',
    C: 'EMOCIONAL: persona con expresión fuerte a un lado, producto al otro, texto en el medio.',
    D: 'MINIMALISTA EXTREMO: un solo elemento + 3 palabras + fondo de color sólido vibrante.',
    E: 'ANTES/DESPUÉS: división diagonal o vertical mostrando transformación impactante.',
  };

  const styleText = styleLabels[style];
  if (!styleText) return '';
  return `[ESTILO DE COMPOSICIÓN OBLIGATORIO: ${styleText}]\n\n`;
}

function buildFinalPrompt(
  item: LaunchStageItem,
  stage: LaunchAiStage,
  analysis: Partial<Analysis> | null,
  marketInsight?: MarketInsight,
  chosenName?: string,
  chosenPromise?: string,
  compositionStyle?: string
): string {
  const aiContent = item.aiContent?.trim();
  const context = buildProductContext(analysis || {}, marketInsight, chosenName, chosenPromise);

  if (stage === 'covers') {
    const stylePrefix = getCompositionStylePrefix(compositionStyle ?? '');
    const extracted = aiContent ? extractImagePrompt(aiContent) : null;
    const visualPrompt = extracted || [
      'Crea una miniatura vertical 4:5 (1080x1350px) para Meta Ads optimizada para alto CTR.',
      `Ángulo del anuncio: ${item.description}.`,
      'Usa colores vibrantes de alto contraste, tipografía sans-serif en negrita legible en móvil, máximo 5 palabras en el titular, y una composición clara con el producto o persona como elemento principal.',
      'No incluyas precios ni logos grandes. El diseño debe detener el scroll y generar curiosidad inmediata.',
    ].join(' ');
    return `${stylePrefix}${context}\n\n${visualPrompt}`;
  }

  if (stage === 'landing') {
    const extracted = aiContent ? extractVisualSuggestion(aiContent) : null;
    const visualPrompt = extracted
      ? `Instrucción visual: ${extracted}`
      : 'Genera una imagen profesional, limpia y moderna para una landing page de e-commerce. El producto debe ser el centro de atención.';
    return `${context}. Sección de landing: ${item.description}. ${visualPrompt}`;
  }

  // Generic fallback for any other stage.
  const base = aiContent || item.description;
  return `${context}\n\n${base}. Genera una imagen profesional y atractiva.`;
}

export default function ImageGenerationModal({
  isOpen,
  onClose,
  mode,
  items,
  stage,
  analysis,
  marketInsight,
  chosenName,
  chosenPromise,
  imageService,
  onConfirm,
}: ImageGenerationModalProps) {
  const allReferenceImages = (analysis?.referenceImages ?? [])
    .filter((img): img is string => typeof img === 'string' && img.startsWith('data:image/'));
  const [selectedRefs, setSelectedRefs] = useState<Set<number>>(new Set(
    allReferenceImages.map((_, i) => i)
  ));

  const [effort, setEffort] = useState<string>('medium');
  const [aspectRatio, setAspectRatio] = useState<string>('4:5');
  const [compositionStyle, setCompositionStyle] = useState<string>('');

  const [itemPrompts, setItemPrompts] = useState<Record<string, string>>({});
  const [generatedResults, setGeneratedResults] = useState<Record<string, string>>({});
  const [expandedPrompts, setExpandedPrompts] = useState<Set<string>>(new Set());
  const [currentItemIndex, setCurrentItemIndex] = useState<number>(-1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ImageGenerationProgress | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [eachProgress, setEachProgress] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      const prompts: Record<string, string> = {};
      items.forEach(item => {
        prompts[item.id] = buildFinalPrompt(
          item,
          stage,
          analysis,
          marketInsight,
          chosenName,
          chosenPromise,
          compositionStyle
        );
      });
      setItemPrompts(prompts);
      setGeneratedResults({});
      setExpandedPrompts(new Set());
      setCurrentItemIndex(-1);
      setIsGenerating(false);
      setError(null);
      setProgress(null);
      setConfirmed(false);
      setEachProgress({});
      setSelectedRefs(new Set(allReferenceImages.map((_, i) => i)));
    }
  }, [isOpen, items, stage, analysis, marketInsight, chosenName, chosenPromise, allReferenceImages.length, compositionStyle]);

  const togglePromptExpanded = useCallback((itemId: string) => {
    setExpandedPrompts(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }, []);

  const toggleRef = useCallback((idx: number) => {
    setSelectedRefs(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  const updatePrompt = useCallback((itemId: string, prompt: string) => {
    setItemPrompts(prev => ({ ...prev, [itemId]: prompt }));
  }, []);

  const generateForItem = useCallback(async (item: LaunchStageItem): Promise<string | null> => {
    const prompt = itemPrompts[item.id] || '';
    if (!prompt.trim()) return null;

    const refImages = allReferenceImages.filter((_, i) => selectedRefs.has(i));

    try {
      const response = await imageService.generate(
        {
          prompt,
          sourceImages: refImages,
          effort: effort as ImageEffort,
          aspectRatio: aspectRatio as AspectRatio,
        },
        (p) => {
          setEachProgress(prev => ({ ...prev, [item.id]: p.message }));
          setProgress(p);
        }
      );

      if (response && response.imageData) {
        return ImageGenerationService.toDataUrl(response.imageData, response.mimeType);
      }
    } catch (err: any) {
      setEachProgress(prev => ({ ...prev, [item.id]: `Error: ${err.message}` }));
      console.error(`Error generating image for item ${item.id}:`, err);
    }
    return null;
  }, [itemPrompts, allReferenceImages, selectedRefs, effort, aspectRatio, imageService]);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setError(null);
    setCurrentItemIndex(0);
    setGeneratedResults({});
    setEachProgress({});
    const results: Record<string, string> = {};

    const validItems = items.filter(item => item.description && itemPrompts[item.id]?.trim());

    if (validItems.length === 0) {
      setError('No hay items con descripción para generar imágenes');
      setIsGenerating(false);
      return;
    }

    for (let i = 0; i < validItems.length; i++) {
      const item = validItems[i];
      setCurrentItemIndex(i);
      setEachProgress(prev => ({ ...prev, [item.id]: `Generando (${i + 1}/${validItems.length})...` }));

      try {
        const dataUrl = await generateForItem(item);
        if (dataUrl) {
          results[item.id] = dataUrl;
          setGeneratedResults(prev => ({ ...prev, [item.id]: dataUrl }));
        }
      } catch (err: any) {
        setEachProgress(prev => ({ ...prev, [item.id]: `Error: ${err.message}` }));
        console.error(`Error generating image for item ${item.id}:`, err);
      }
    }

    setCurrentItemIndex(-1);
    setIsGenerating(false);

    if (Object.keys(results).length === 0) {
      setError('No se pudo generar ninguna imagen');
    }
  }, [items, itemPrompts, generateForItem]);

  const handleConfirm = useCallback(async () => {
    setConfirmed(true);
    try {
      const results: ImageGenResult[] = items
        .filter(item => generatedResults[item.id])
        .map(item => ({
          itemId: item.id,
          prompt: itemPrompts[item.id] || item.description,
          imageDataUrl: generatedResults[item.id],
        }));
      await onConfirm(results);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al confirmar');
      setConfirmed(false);
    }
  }, [generatedResults, items, itemPrompts, onConfirm, onClose]);

  const handleDownload = useCallback((dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const totalCount = items.filter(i => i.description).length;
  const generatedCount = Object.keys(generatedResults).length;
  const hasResults = generatedCount > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="fixed inset-x-4 top-8 bottom-8 md:top-12 md:bottom-12 md:max-w-3xl mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-extrabold text-zinc-800 dark:text-zinc-200">
                  {mode === 'batch'
                    ? `Generar Imágenes: ${stage === 'covers' ? 'Covers' : 'Landing Page'} (${totalCount})`
                    : `Generar Imagen: ${items[0]?.description || ''}`
                  }
                </h3>
              </div>
              <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 transition cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body - scrollable */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Reference images */}
              {allReferenceImages.length > 0 ? (
                <div>
                  <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 block mb-2">
                    Imágenes de referencia ({selectedRefs.size} seleccionadas)
                  </label>
                  <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                    {allReferenceImages.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => toggleRef(idx)}
                        className={`relative aspect-[4/5] rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                          selectedRefs.has(idx)
                            ? 'border-indigo-500 ring-1 ring-indigo-400'
                            : 'border-zinc-200 dark:border-zinc-700 opacity-50 hover:opacity-80'
                        }`}
                      >
                        <img src={img} alt={`Ref ${idx + 1}`} className="w-full h-full object-cover" />
                        {selectedRefs.has(idx) && (
                          <div className="absolute top-1 right-1 w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-zinc-400 italic bg-zinc-50 dark:bg-zinc-950 rounded-xl px-3 py-2 border border-zinc-100 dark:border-zinc-800">
                  No hay imágenes de referencia para este producto
                </div>
              )}

              {/* Selectors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 block mb-1.5">Esfuerzo</label>
                  <CustomSelect
                    value={effort}
                    onChange={setEffort}
                    options={EFFORT_OPTIONS}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 block mb-1.5">Aspect Ratio</label>
                  <CustomSelect
                    value={aspectRatio}
                    onChange={setAspectRatio}
                    options={ASPECT_OPTIONS}
                  />
                </div>
              </div>

              {/* Composition style selector */}
              <div>
                <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 block mb-1.5">
                  Estilo de composición (global)
                </label>
                <CustomSelect
                  value={compositionStyle}
                  onChange={setCompositionStyle}
                  options={COMPOSITION_STYLE_OPTIONS}
                />
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                  Este estilo se aplica a todos los covers al generar.
                </p>
              </div>

              {/* Items / Prompts */}
              <div>
                <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 block mb-2">
                  {mode === 'batch' ? 'Prompts por item:' : 'Prompt:'}
                </label>
                <div className="space-y-3">
                  {items.filter(item => item.description).map((item, idx) => (
                    <div key={item.id} className="bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800 overflow-hidden">
                      <button
                        onClick={() => togglePromptExpanded(item.id)}
                        className="w-full flex items-center justify-between p-3 text-left cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-900/50 transition"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 block">
                            #{idx + 1}: {item.description}
                          </span>
                          {!expandedPrompts.has(item.id) && (
                            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5 pr-4">
                              {itemPrompts[item.id]?.slice(0, 120) || ''}
                              {(itemPrompts[item.id]?.length || 0) > 120 ? '...' : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {generatedResults[item.id] && (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">✅ Generada</span>
                          )}
                          {eachProgress[item.id] && !generatedResults[item.id] && (
                            <span className="text-[10px] text-indigo-500 animate-pulse">{eachProgress[item.id]}</span>
                          )}
                          <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                            {expandedPrompts.has(item.id) ? (
                              <>
                                <ChevronUp className="w-3 h-3" /> Ocultar prompt
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3 h-3" /> Ver prompt
                              </>
                            )}
                          </span>
                        </div>
                      </button>

                      <AnimatePresence>
                        {expandedPrompts.has(item.id) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-3 pb-3">
                              <textarea
                                value={itemPrompts[item.id] || ''}
                                onChange={e => updatePrompt(item.id, e.target.value)}
                                className="w-full text-[10px] px-2 py-1.5 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:outline-none focus:border-indigo-400 resize-none"
                                rows={5}
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>

              {/* Progress bar */}
              {isGenerating && progress && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-zinc-500">{progress.message}</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {generatedCount}/{totalCount}
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-indigo-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.round((generatedCount / totalCount) * 100)}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="text-[10px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl px-3 py-2 border border-rose-200 dark:border-rose-800">
                  {error}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 shrink-0 bg-zinc-50/50 dark:bg-zinc-950/50">
              <div className="flex items-center gap-2">
                {!isGenerating && (
                  <button
                    onClick={handleGenerate}
                    disabled={totalCount === 0}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {mode === 'batch' ? `Generar todas (${totalCount})` : 'Generar Imagen'}
                  </button>
                )}
                {isGenerating && (
                  <div className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30 rounded-xl">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generando...
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {hasResults && !isGenerating && (
                  <button
                    onClick={handleConfirm}
                    disabled={confirmed}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Confirmar ({generatedCount})
                  </button>
                )}
                <button
                  onClick={onClose}
                  disabled={isGenerating}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
