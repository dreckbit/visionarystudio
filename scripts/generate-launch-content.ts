/**
 * Script para generar contenido de lanzamiento e imágenes de covers usando
 * el backend real de la aplicación (localhost:3001).
 *
 * Uso:
 *   1. Editá scripts/product-input.json con los datos reales de tu producto.
 *   2. Asegurate de que el servidor esté corriendo: pnpm dev:server
 *   3. Corré: pnpm exec tsx scripts/generate-launch-content.ts
 *
 * El resultado se guarda en public/debug-generation/.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.resolve(__dirname, '../public/debug-generation');
const SERVER_URL = 'http://localhost:3001';

interface ProductInput {
  productName: string;
  devReferenceName: string;
  devDescription: string;
  devReviews: string;
  keywords: string;
  needFulfilled: string;
  offerType: string;
  offerDetails: string;
  sellingAngle: string;
  sellPrice: number;
  aov: string;
  store: string;
  collection: string;
  country: string;
  referenceImages: string[]; // base64 data URLs
}

interface GeminiTextResponse {
  content: string;
}

interface GeminiImageResponse {
  imageData: string;
  mimeType: string;
  stepText?: string | null;
}

async function generateText(prompt: string, images?: string[], stageHint?: string): Promise<string> {
  const response = await fetch(`${SERVER_URL}/api/ai/gemini-text/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemPrompt:
        'Sos el Sistema Maestro "El Arquitecto de Ventas". Respondé en español siguiendo estrictamente el formato solicitado.',
      userPrompt: prompt,
      images: images?.map(dataUrl => {
        const match = dataUrl.match(/^data:(.+?);base64,(.+)$/);
        if (!match) throw new Error('Invalid data URL');
        return { type: 'base64', mimeType: match[1], data: match[2] };
      }),
      temperature: 0.7,
      maxTokens: stageHint === 'covers' ? 8192 : 4096,
      model: 'gemini-2.5-flash',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Text generation failed: ${response.status} ${error}`);
  }

  const data = (await response.json()) as GeminiTextResponse;
  return data.content;
}

async function generateImage(prompt: string, sourceImages: string[]): Promise<GeminiImageResponse> {
  const response = await fetch(`${SERVER_URL}/api/ai/gemini-image/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      sourceImages,
      aspectRatio: '4:5',
      imageSize: '2K',
      model: 'gemini-3.1-flash-image',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Image generation failed: ${response.status} ${error}`);
  }

  return (await response.json()) as GeminiImageResponse;
}

async function loadPrompt(name: string): Promise<string> {
  const filePath = path.resolve(__dirname, `../public/ai-prompts/${name}.md`);
  return fs.readFile(filePath, 'utf-8');
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value),
    template
  );
}

function parseMarketInsight(content: string): Record<string, string> {
  const insight: Record<string, string> = {};
  const patterns: Record<string, RegExp> = {
    painPoint: /\*\*El Dolor:\*\*\s*\n\s*-\s*\*\*[^*]+\*\*\s*:\s*([\s\S]*?)(?=\n\s*-\s*\*\*La Solución|\n---)/,
    dreamOutcome: /\*\*La Solución Real:\*\*\s*\n\s*-\s*\*\*[^*]+\*\*\s*:\s*([\s\S]*?)(?=\n---)/,
    buyerAvatar: /\*\*Avatar:\*\*\s*(.+)/,
    buyerStrata: /\*\*Estrato:\*\*\s*(.+)/,
    localSlang: /\*\*Jerga:\*\*\s*(.+)/,
    fears: /\*\*Miedos:\*\*\s*(.+)/,
    objections: /\*\*Objeciones:\*\*\s*(.+)/,
    marketAngle: /\*\*Ángulo:\*\*\s*(.+)/,
    verdict: /\*\*Estado:\*\*\s*(.+)/,
  };

  for (const [key, regex] of Object.entries(patterns)) {
    const match = content.match(regex);
    if (match) {
      insight[key] = match[1].trim().split('\n')[0].trim();
    }
  }
  return insight;
}

function parseCovers(content: string): Array<{ title: string; prompt: string }> {
  const sections = content
    .split(/(?=^###\s+🖼️\s+Cover\s+-\s+.+$)/m)
    .map(s => s.trim())
    .filter(Boolean);

  const covers: Array<{ title: string; prompt: string }> = [];
  for (const section of sections) {
    if (!/^###\s+🖼️\s+Cover/m.test(section)) continue;
    const titleMatch = section.match(/^###\s+🖼️\s+Cover\s+-\s+(.+)$/m);
    const promptMatch = section.match(/\*\*Prompt para generar la imagen:\*\*\s*\n([\s\S]*?)(?=\n---|\n### |\n\n## |$)/i);
    if (titleMatch && promptMatch) {
      covers.push({
        title: titleMatch[1].trim(),
        prompt: promptMatch[1].trim(),
      });
    }
  }
  return covers;
}

async function main() {
  const inputPath = path.resolve(__dirname, 'product-input.json');
  const rawInput = await fs.readFile(inputPath, 'utf-8');
  const input: ProductInput = JSON.parse(rawInput);

  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const baseVars: Record<string, string> = {
    productName: input.productName,
    chosenName: input.productName,
    chosenPromise: input.sellingAngle,
    devReferenceName: input.devReferenceName,
    devDescription: input.devDescription,
    devReviews: input.devReviews,
    keywords: input.keywords,
    needFulfilled: input.needFulfilled,
    offerType: input.offerType,
    offerDetails: input.offerDetails,
    sellingAngle: input.sellingAngle,
    sellPrice: input.sellPrice ? `${Number(input.sellPrice).toLocaleString('es-CO')} COP` : '',
    aov: input.aov,
    store: input.store,
    collection: input.collection,
    country: input.country,
    referenceImages: input.referenceImages.length ? '[Imágenes de referencia adjuntas]' : '',
    productDescription: input.devDescription,
    adScript: input.sellingAngle,
  };

  // 1. Market study
  console.log('Generando estudio de mercado...');
  const marketTemplate = await loadPrompt('market-study');
  const marketPrompt = fillTemplate(marketTemplate, baseVars);
  const marketContent = await generateText(marketPrompt, input.referenceImages);
  const marketInsight = parseMarketInsight(marketContent);
  await fs.writeFile(path.join(OUTPUT_DIR, '01-market-study.md'), marketContent, 'utf-8');

  const enrichedVars = { ...baseVars, ...marketInsight };

  // 2. Covers
  console.log('Generando covers...');
  const coversTemplate = await loadPrompt('covers-generic');
  const coversPrompt = fillTemplate(coversTemplate, enrichedVars);
  const coversContent = await generateText(coversPrompt, input.referenceImages, 'covers');
  await fs.writeFile(path.join(OUTPUT_DIR, '02-covers.md'), coversContent, 'utf-8');

  const covers = parseCovers(coversContent);
  console.log(`  → ${covers.length} covers parseados`);

  // 3. Landing
  console.log('Generando landing...');
  const landingTemplate = await loadPrompt('landing-page');
  const landingPrompt = fillTemplate(landingTemplate, enrichedVars);
  const landingContent = await generateText(landingPrompt, input.referenceImages);
  await fs.writeFile(path.join(OUTPUT_DIR, '03-landing.md'), landingContent, 'utf-8');

  // 4. Generate cover images
  console.log('Generando imágenes de covers...');
  for (let i = 0; i < covers.length; i++) {
    const cover = covers[i];
    console.log(`  → Cover ${i + 1}: ${cover.title}`);
    try {
      const result = await generateImage(cover.prompt, input.referenceImages);
      const ext = result.mimeType === 'image/jpeg' ? 'jpg' : 'png';
      const filename = `cover-${String(i + 1).padStart(2, '0')}-${cover.title.replace(/\W+/g, '-').toLowerCase()}.${ext}`;
      const buffer = Buffer.from(result.imageData, 'base64');
      await fs.writeFile(path.join(OUTPUT_DIR, filename), buffer);
      console.log(`     ✓ Guardado ${filename} (${buffer.length} bytes)`);
    } catch (err: any) {
      console.error(`     ✗ Error: ${err.message}`);
    }
  }

  console.log('\n✅ Listo. Revisá los archivos en public/debug-generation/');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
