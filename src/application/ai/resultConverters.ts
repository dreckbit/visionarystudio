import {
  LaunchAiStage,
  LaunchStage,
  LaunchStageItem,
  MarketInsight,
  NamingOption,
  ProductLaunch,
  StudioPiecePatch,
  UnifiedStudio,
  COPY_ANGLES,
  COVER_ANGLES,
  type CoverAngle,
  type CompositionStyle,
  type GeneratedCoverSpec,
} from '@/types';

const ANGLE_SPANISH_TO_CANONICAL: Record<string, CoverAngle> = {
  beneficio: 'Beneficio Específico',
  testimonio: 'Testimonio',
  emocional: 'Emocional',
  comparacion: 'Comparación',
  validacion: 'Validación',
};

const COPY_ANGLE_KEYS = Object.keys(ANGLE_SPANISH_TO_CANONICAL);

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s/g, '');
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function extractJsonObject(content: string): string | undefined {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return undefined;
  }
  return content.slice(start, end + 1);
}

function createAssetItemFromJson(
  spanishKey: string,
  data: unknown
): LaunchStageItem | null {
  const angle = ANGLE_SPANISH_TO_CANONICAL[spanishKey];
  if (!angle || !data || typeof data !== 'object' || Array.isArray(data)) {
    return null;
  }
  const d = data as Record<string, unknown>;
  const copyFb = String(d.copy_fb ?? '');
  const copyTiktok = String(d.copy_tiktok ?? '');
  const guion = String(d.guion_video ?? '');
  const gancho = String(d.gancho ?? '');
  const razon = String(d.razon ?? '');
  const aiContent = [
    `### 🎬 ${angle}`,
    '',
    `**Gancho:** ${gancho}`,
    `**Razón:** ${razon}`,
    '',
    '**Meta:**',
    copyFb,
    '',
    '**TikTok:**',
    copyTiktok,
    '',
    '**Guión:**',
    guion,
  ].join('\n');

  return {
    id: generateId(),
    description: angle,
    completed: false,
    source: 'ai',
    aiContent,
    metaCopy: copyFb,
    tiktokCopy: copyTiktok,
    script: guion,
    hook: gancho,
    rationale: razon,
    itemType: 'angle',
  };
}

function createCopyItemFromJson(
  spanishKey: string,
  metaData: unknown,
  tiktokData: unknown
): LaunchStageItem | null {
  const angle = ANGLE_SPANISH_TO_CANONICAL[spanishKey];
  if (
    !angle ||
    !metaData ||
    typeof metaData !== 'object' ||
    Array.isArray(metaData) ||
    !tiktokData ||
    typeof tiktokData !== 'object' ||
    Array.isArray(tiktokData)
  ) {
    return null;
  }
  const meta = metaData as Record<string, unknown>;
  const tiktok = tiktokData as Record<string, unknown>;
  const primaryText = String(meta.primary_text ?? '');
  const headline = String(meta.headline ?? '');
  const cta = String(meta.cta ?? '');
  const caption = String(tiktok.caption ?? '');
  const visualHook = String(tiktok.hook_visual ?? '');
  if (!primaryText && !caption) {
    return null;
  }

  const aiContent = [
    `### 📝 Copy - ${angle}`,
    '',
    '**Primary text:**',
    primaryText,
    '',
    '**Headline:**',
    headline,
    '',
    '**CTA:**',
    cta,
    '',
    '**Visual hook:**',
    visualHook,
    '',
    '**Caption:**',
    caption,
  ].join('\n');

  return {
    id: generateId(),
    description: angle,
    completed: false,
    source: 'ai',
    aiContent,
    primaryText,
    headline,
    cta,
    visualHook,
    caption,
    metaCopy: primaryText,
    tiktokCopy: caption,
  };
}

function mergeItem(
  existing: LaunchStageItem,
  generated: LaunchStageItem
): LaunchStageItem {
  return {
    ...generated,
    id: existing.id,
    description: existing.description,
    completed: existing.completed,
    cost: existing.cost,
    costType: existing.costType,
    costLabel: existing.costLabel,
    notes: existing.notes,
    imageUrl: existing.imageUrl,
    itemType: existing.itemType
  };
}

export function mergeAiItems(
  existing: LaunchStageItem[],
  generated: LaunchStageItem[],
  options: { stage?: LaunchAiStage; targetItemId?: string } = {}
): LaunchStageItem[] {
  if (options.stage === 'mercado') {
    if (existing.length === 0) return generated;
    const firstGenerated = generated[0] ?? existing[0];
    return [mergeItem(existing[0], firstGenerated)];
  }

  const usedIndices = new Set<number>();
  const result: LaunchStageItem[] = [];

  for (const generatedItem of generated) {
    const generatedTitle = normalizeTitle(generatedItem.description);
    let matchIndex = -1;

    for (let i = 0; i < existing.length; i++) {
      if (usedIndices.has(i)) continue;
      const existingTitle = normalizeTitle(existing[i].description);
      if (
        generatedTitle &&
        (existingTitle === generatedTitle ||
          existingTitle.includes(generatedTitle) ||
          generatedTitle.includes(existingTitle))
      ) {
        matchIndex = i;
        break;
      }
    }

    if (matchIndex === -1 && options.targetItemId) {
      matchIndex = existing.findIndex(item => item.id === options.targetItemId);
      if (matchIndex !== -1 && usedIndices.has(matchIndex)) {
        matchIndex = -1;
      }
    }

    if (matchIndex !== -1) {
      usedIndices.add(matchIndex);
      result.push(mergeItem(existing[matchIndex], generatedItem));
    } else {
      result.push(generatedItem);
    }
  }

  // Keep any existing items that were not matched, preserving their original order.
  for (let i = 0; i < existing.length; i++) {
    if (!usedIndices.has(i)) {
      result.push(existing[i]);
    }
  }

  return result;
}

function createAiItem(content: string): LaunchStageItem {
  const trimmed = content.trim();
  const title = trimmed
    .split('\n')[0]
    .replace(/^#{2,3}\s+/, '')
    .replace(/^\s*[^\p{L}\p{N}]+\s*/u, '')
    .slice(0, 80);
  return {
    id: generateId(),
    description: title,
    completed: false,
    source: 'ai',
    aiContent: trimmed
  };
}

function createSingleItem(content: string): LaunchStageItem[] {
  const trimmed = content.trim();
  if (!trimmed) return [];
  return [createAiItem(trimmed)];
}

function splitByHeaders(content: string): string[] {
  // Split by markdown headers (## or ###) while keeping the header text in each chunk
  const parts = content.split(/(?=^#{2,3}\s+.+$)/m).map(s => s.trim()).filter(Boolean);
  return parts.length >= 2 ? parts : [];
}

/** Parse a single asset section to extract scene, sampleContext, script */
export function parseAssetSections(text: string): { scene: string; sampleContext: string; script: string } {
  // Use `(?=\n##\s|\Z)` where \Z matches the true end of the string. In JS
  // there is no \Z, so we use a negative lookahead that asserts no characters
  // remain. This avoids the multiline `$` trap where `$` matches end-of-line.
  const sceneMatch = text.match(/^##\s*Scene\s*\n([\s\S]*?)(?=\n##\s|(?![\s\S]))/m);
  const contextMatch = text.match(/^##\s*Sample Context\s*\n([\s\S]*?)(?=\n##\s|(?![\s\S]))/m);
  const scriptMatch = text.match(/^##\s*Gui[óo]n\s*\n([\s\S]*?)(?=\n##\s|(?![\s\S]))/m);
  return {
    scene: (sceneMatch?.[1] ?? '').trim(),
    sampleContext: (contextMatch?.[1] ?? '').trim(),
    script: (scriptMatch?.[1] ?? '').trim(),
  };
}

function extractFieldBlock(content: string, label: string): string {
  if (!content || !label) return '';

  const lines = content.split('\n');
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const headerRegex = new RegExp(`^(\\s*)[-*]?\\s*\\*\\*${escaped}\\s*[:\\-]?\\s*\\*\\*\\s*(.*)$`, 'i');

  const startIndex = lines.findIndex(line => headerRegex.test(line));
  if (startIndex === -1) return '';

  const match = lines[startIndex].match(headerRegex);
  if (!match) return '';

  const baseIndent = match[1].length;
  const sameLineValue = match[2].trim();
  const parts: string[] = sameLineValue ? [sameLineValue] : [];

  for (let i = startIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      parts.push('');
      continue;
    }

    if (/^---+/.test(trimmed)) break;
    if (/^####/.test(trimmed)) break;

    const otherFieldMatch = line.match(/^(\s*)[-*]?\s*\*\*[^*]+?\s*[:\-]?\s*\*\*\s*(.*)$/);
    if (otherFieldMatch) {
      const otherIndent = otherFieldMatch[1].length;
      if (otherIndent <= baseIndent) break;
    }

    parts.push(trimmed);
  }

  return parts.join('\n').trim();
}

export function parseMarketInsight(content: string): MarketInsight {
  if (!content || !content.trim()) return {};

  const sellingAngle = extractFieldBlock(content, 'Ángulo');
  const offerAngle = extractFieldBlock(content, 'Ángulo de oferta') || sellingAngle;

  const insight: MarketInsight = {};
  const setIfPresent = (key: keyof MarketInsight, value: string) => {
    if (value) insight[key] = value;
  };

  setIfPresent('painPoint', extractFieldBlock(content, 'El Dolor'));
  setIfPresent('dreamOutcome', extractFieldBlock(content, 'La Solución Real'));
  setIfPresent('buyerAvatar', extractFieldBlock(content, 'Avatar'));
  setIfPresent('buyerStrata', extractFieldBlock(content, 'Estrato'));
  setIfPresent('localSlang', extractFieldBlock(content, 'Jerga'));
  setIfPresent('fears', extractFieldBlock(content, 'Miedos'));
  setIfPresent('objections', extractFieldBlock(content, 'Objeciones'));
  setIfPresent('sellingAngle', sellingAngle);
  setIfPresent('marketAngle', sellingAngle || offerAngle);
  setIfPresent('verdict', extractFieldBlock(content, 'Estado'));
  setIfPresent('offerAngle', offerAngle);

  return insight;
}

export function parseMarketInsightFromJson(content: string): MarketInsight | undefined {
  const raw = extractJsonObject(content);
  if (!raw) return undefined;

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return undefined;
    }
    const marketAngle = parsed.marketAngle ? String(parsed.marketAngle) : '';
    if (!marketAngle.trim()) return undefined;

    const insight: MarketInsight = {};
    const setIfPresent = (key: keyof MarketInsight, value: unknown) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        insight[key] = String(value);
      }
    };

    setIfPresent('painPoint', parsed.painPoint);
    setIfPresent('dreamOutcome', parsed.dreamOutcome);
    setIfPresent('buyerAvatar', parsed.buyerAvatar);
    setIfPresent('buyerStrata', parsed.buyerStrata);
    setIfPresent('localSlang', parsed.localSlang);
    setIfPresent('fears', parsed.fears);
    setIfPresent('objections', parsed.objections);
    insight.sellingAngle = marketAngle;
    insight.marketAngle = marketAngle;
    setIfPresent('verdict', parsed.verdict);

    return insight;
  } catch {
    return undefined;
  }
}

export function marketResultToItems(content: string): LaunchStageItem[] {
  // Mercado is a single cohesive market intelligence report — don't split
  return createSingleItem(content);
}

export function assetsResultToItems(content: string): LaunchStageItem[] {
  const raw = extractJsonObject(content);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const assetsRoot =
        parsed.assets && typeof parsed.assets === 'object' && !Array.isArray(parsed.assets)
          ? (parsed.assets as Record<string, unknown>)
          : undefined;
      const angulos = assetsRoot?.angulos;
      if (angulos && typeof angulos === 'object' && !Array.isArray(angulos)) {
        const items = COPY_ANGLE_KEYS.map((key) =>
          createAssetItemFromJson(key, (angulos as Record<string, unknown>)[key])
        ).filter((item): item is LaunchStageItem => item !== null);
        if (items.length > 0) {
          const nota = assetsRoot.nota_comprador;
          if (typeof nota === 'string' && nota.trim()) {
            items[0].notes = items[0].notes
              ? `${items[0].notes}\n\n${nota.trim()}`
              : nota.trim();
          }
          return items;
        }
      }
    } catch {
      // Fall back to the legacy markdown parser below.
    }
  }

  // Extract and strip stage-level music section before angle splitting
  // so it doesn't leak into the last angle's parsing
  const musicMatch = content.match(/^### \uD83C\uDFB5\s*M[úu]sica\s*\n([\s\S]*)$/m);
  const musicContent = musicMatch?.[1]?.trim() || '';
  const cleanContent = musicMatch ? content.slice(0, musicMatch.index).trim() : content;

  // Split by angle headers (### 🎬) — each angle is one asset item
  const angles = cleanContent.split(/(?=^### \uD83C\uDFAC\s+.+$)/m)
    .map(s => s.trim())
    .filter(Boolean);
  const valid = angles.filter(a => /^### \uD83C\uDFAC/m.test(a));

  if (valid.length >= 1) {
    const items = valid.map(a => {
      const base = createAiItem(a);
      const parsed = parseAssetSections(a);
      return { ...base, scene: parsed.scene, sampleContext: parsed.sampleContext, script: parsed.script };
    });
    // Store stage-level music on the first item
    if (musicContent && items[0]) {
      items[0] = { ...items[0], music: musicContent };
    }
    return items;
  }
  // Fallback: whole content as one item (with music if found)
  const fallback = createSingleItem(cleanContent || content);
  if (musicContent && fallback[0]) {
    fallback[0] = { ...fallback[0], music: musicContent };
  }
  return fallback;
}

export function coversResultToItems(content: string): LaunchStageItem[] {
  // Covers are now generated per angle (5 covers). Split by the cover header
  // so each one becomes an editable item in the launch stage.
  const sections = content.split(/(?=^### \uD83D\uDDBC\uFE0F\s+Cover\s+-\s+.+$)/m)
    .map(s => s.trim())
    .filter(Boolean);

  const valid = sections.filter(s => /^### \uD83D\uDDBC\uFE0F\s+Cover\s+-/m.test(s));

  if (valid.length >= 1) {
    return valid.map(s => {
      const base = createAiItem(s);
      // Derive a clean description from the header for the UI list.
      const headerMatch = s.match(/^### \uD83D\uDDBC\uFE0F\s+Cover\s+-\s+(.+)$/m);
      const description = headerMatch?.[1]?.trim() ?? base.description;
      const { es: imagePrompt, en: imagePromptEn } = parseBilingualPrompt(s);
      return { ...base, description, imagePrompt, imagePromptEn };
    });
  }

  return createSingleItem(content);
}

export function landingResultToItems(content: string): LaunchStageItem[] {
  // Landing page: split by section headers (### 🎯, ### 💥, etc.)
  const sections = splitByHeaders(content);
  if (sections.length >= 2) {
    return sections.map(s => createAiItem(s));
  }
  return createSingleItem(content);
}

function normalizeAngle(raw: string): CoverAngle | null {
  const normalized = normalizeTitle(raw);
  return COPY_ANGLES.find((angle) => normalizeTitle(angle) === normalized) ?? null;
}

export function copyResultToItems(content: string): LaunchStageItem[] {
  const raw = extractJsonObject(content);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const adCopyRoot =
        parsed.adCopy &&
        typeof parsed.adCopy === 'object' &&
        !Array.isArray(parsed.adCopy)
          ? (parsed.adCopy as Record<string, unknown>)
          : undefined;
      const meta =
        adCopyRoot?.meta &&
        typeof adCopyRoot.meta === 'object' &&
        !Array.isArray(adCopyRoot.meta)
          ? (adCopyRoot.meta as Record<string, unknown>)
          : undefined;
      const tiktok =
        adCopyRoot?.tiktok &&
        typeof adCopyRoot.tiktok === 'object' &&
        !Array.isArray(adCopyRoot.tiktok)
          ? (adCopyRoot.tiktok as Record<string, unknown>)
          : undefined;
      if (meta && tiktok) {
        const items = COPY_ANGLE_KEYS.map((key) =>
          createCopyItemFromJson(key, meta[key], tiktok[key])
        ).filter((item): item is LaunchStageItem => item !== null);
        if (items.length > 0) return items;
      }
    } catch {
      // Fall back to the legacy markdown parser below.
    }
  }

  const sections = content
    .split(/(?=^###\s*📝\s*Copy\s*-\s+.+$)/m)
    .map((s) => s.trim())
    .filter(Boolean);

  const valid = sections.filter((s) => /^###\s*📝\s*Copy\s*-\s+/m.test(s));
  if (valid.length === 0) return [];

  const items: LaunchStageItem[] = [];
  for (const section of valid) {
    const headerMatch = section.match(/^###\s*📝\s*Copy\s*-\s+(.+)$/m);
    const rawAngle = headerMatch?.[1]?.trim() ?? '';
    const angle = normalizeAngle(rawAngle);
    if (!angle) continue;

    const metaCopy = extractFieldBlock(section, 'Meta');
    const tiktokCopy = extractFieldBlock(section, 'TikTok');
    if (!metaCopy || !tiktokCopy) continue;

    items.push({
      ...createAiItem(section),
      description: angle,
      metaCopy,
      tiktokCopy,
    });
  }

  return items;
}

export function namingResultToItems(content: string): LaunchStageItem[] {
  const lines = content.split('\n');
  const options: LaunchStageItem[] = [];

  for (const line of lines) {
    const match = line.match(/^\s*\d+\.\s*(.+)$/);
    if (match) {
      options.push({
        ...createAiItem(match[1]),
        description: match[1].trim()
      });
    }
  }

  if (options.length > 0) {
    return options.slice(0, 5);
  }

  return createSingleItem(content);
}

/** Parse naming output into structured options (name, promise, rationale). */
export function parseNamingOptions(content: string): NamingOption[] {
  const raw = extractJsonObject(content);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const opciones = Array.isArray(parsed.opciones) ? parsed.opciones : [];
      if (opciones.length > 0) {
        return opciones.slice(0, 5).map((opt: unknown) => {
          const o = (opt && typeof opt === 'object' ? opt : {}) as Record<string, unknown>;
          return {
            name: String(o.marca ?? o.name ?? ''),
            promise: String(o.promesa ?? o.promise ?? ''),
            rationale: String(o.enfoque ?? o.rationale ?? ''),
          };
        });
      }
    } catch {
      // Fall back to the legacy markdown parser below.
    }
  }

  const items = namingResultToItems(content);
  // If namingResultToItems fell back to a single raw-content item, there are
  // no properly numbered options; return an empty array so validation fails.
  if (items.length === 1 && !/^\s*\d+\.\s*/.test(items[0].description)) {
    return [];
  }
  return items.map((item) => {
    const description = item.description || '';
    const separator = ' - ';
    const idx = description.indexOf(separator);
    if (idx >= 0) {
      return {
        name: description.slice(0, idx).trim(),
        promise: description.slice(idx + separator.length).trim(),
        rationale: '',
      };
    }
    return { name: description, promise: '', rationale: '' };
  });
}

/** Parse landing output into section items. */
export function parseLandingOutput(content: string): LaunchStageItem[] {
  return landingResultToItems(content);
}

function parseBilingualPrompt(section: string): { es?: string; en?: string } {
  const esMatch = section.match(
    /\*\*Prompt para generar la imagen \(ES\):\*\*\s*\n([\s\S]*?)(?=\n\*\*Prompt para generar la imagen \(EN\):\*\*|\n---|\n### |\n\n## |$)/i
  );
  const enMatch = section.match(
    /\*\*Prompt para generar la imagen \(EN\):\*\*\s*\n([\s\S]*?)(?=\n---|\n### |\n\n## |$)/i
  );
  return {
    es: esMatch?.[1]?.trim(),
    en: enMatch?.[1]?.trim(),
  };
}

function parseCompositionStyle(raw: string): CompositionStyle | null {
  const first = raw.trim().charAt(0).toUpperCase();
  if (first >= 'A' && first <= 'E') return first as CompositionStyle;
  return null;
}

function parseCoverSection(section: string): GeneratedCoverSpec | null {
  const headerMatch = section.match(/^### \uD83D\uDDBC\uFE0F\s+Cover\s+-\s+(.+)$/m);
  const angle = headerMatch?.[1]?.trim() ?? '';
  if (!COVER_ANGLES.includes(angle as CoverAngle)) {
    return null;
  }

  const trigger = extractFieldBlock(section, 'Gatillo elegido');
  const compositionRaw = extractFieldBlock(section, 'Estilo de composición');
  const composition = parseCompositionStyle(compositionRaw);
  const headline = extractFieldBlock(section, 'Titular sugerido');
  const { es: imagePrompt, en: imagePromptEn } = parseBilingualPrompt(section);

  if (!trigger || !composition || !headline || !imagePrompt || !imagePromptEn) {
    return null;
  }

  return {
    angle: angle as CoverAngle,
    trigger,
    composition,
    headline,
    imagePrompt,
    imagePromptEn,
  };
}

/** Parse the bilingual cover output from the dedicated covers stage. */
export function parseCoversOutput(content: string): GeneratedCoverSpec[] {
  const sections = content
    .split(/(?=^### \uD83D\uDDBC\uFE0F\s+Cover\s+-\s+.+$)/m)
    .map((s) => s.trim())
    .filter(Boolean);

  const covers: GeneratedCoverSpec[] = [];
  for (const section of sections) {
    const parsed = parseCoverSection(section);
    if (parsed) {
      covers.push(parsed);
    }
  }
  return covers;
}

/* ═══════════════════════════════════════════════════════
   UNIFIED STUDIO DISTRIBUTION
   ═══════════════════════════════════════════════════════

   Functions that take a validated `UnifiedStudio` (single-pass output of the
   master prompt) and distribute it to:
   - Shared launch-level variables (chosenName, chosenPromise, marketInsight)
   - The `items` array of each LaunchStage (mercado, naming, assets, covers,
     landing) reusing the existing `mergeAiItems` strategy so the user's
     manual edits (id, completed, cost, notes, imageUrl, itemType) survive
     the regeneration.
*/

/** Build the `MarketInsight` shape that downstream stages inject as `{{...}}`. */
export function buildMarketInsightFromStudio(
  market: UnifiedStudio['market']
): MarketInsight {
  return {
    painPoint: market.painPoint,
    dreamOutcome: market.dreamOutcome,
    buyerAvatar: market.buyerAvatar,
    buyerStrata: market.strata,
    localSlang: market.localSlang.join(', '),
    fears: market.fears.join(', '),
    objections: market.objections.join(', '),
    sellingAngle: market.marketAngle,
    verdict: market.verdict,
  };
}

/** Serialise the entire market block into a single `LaunchStageItem.aiContent`. */
function serialiseMarket(studio: UnifiedStudio): string {
  const m = studio.market;
  return [
    `**Producto:** ${studio.product.name}`,
    '',
    '## BUYER PERSONA',
    `**Avatar:** ${m.buyerAvatar}`,
    `**Estrato:** ${m.strata}`,
    `**Jerga local:** ${m.localSlang.join(', ')}`,
    '',
    '## DEMANDA',
    `**El Dolor:** ${m.painPoint}`,
    `**La Solución Real:** ${m.dreamOutcome}`,
    `**Ángulo de venta:** ${m.marketAngle}`,
    '',
    '## OBJECIONES Y MIEDOS',
    `**Miedos:** ${m.fears.join(', ')}`,
    `**Objeciones:** ${m.objections.join(', ')}`,
    '',
    '## VEREDICTO',
    `**Veredicto:** ${m.verdict}`,
  ].join('\n');
}

/** Single item for the `mercado` stage with the whole market report as `aiContent`. */
export function studioMercadoToItems(studio: UnifiedStudio): LaunchStageItem[] {
  const content = serialiseMarket(studio);
  return [createAiItem(content)];
}

/** Five items for the `assets` stage, one per angle, with structured fields filled. */
export function studioAssetsToItems(studio: UnifiedStudio): LaunchStageItem[] {
  return studio.assets.map((angle) => ({
    ...createAiItem(
      [
        `### 🎬 ${angle.angle}`,
        '',
        '## Scene',
        angle.scene,
        '',
        '## Sample Context',
        angle.sampleContext,
        '',
        '## Guión',
        angle.script,
      ].join('\n')
    ),
    description: angle.angle,
    itemType: 'angle' as const,
    scene: angle.scene,
    sampleContext: angle.sampleContext,
    script: angle.script,
  }));
}

/** Five items for the `covers` stage, with `imagePrompt` preserved as `aiContent`. */
export function studioCoversToItems(studio: UnifiedStudio): LaunchStageItem[] {
  return studio.covers.map((cover) => {
    const block = [
      `### 🖼️ Cover - ${cover.angle}`,
      '',
      `**Gatillo elegido:** ${cover.trigger}`,
      `**Estilo de composición:** ${cover.composition}`,
      `**Titular sugerido:** ${cover.headline}`,
      '',
      '**Prompt para generar la imagen:**',
      cover.imagePrompt,
      cover.imagePromptEn ? `\n(EN): ${cover.imagePromptEn}` : '',
    ].join('\n');
    return {
      ...createAiItem(block),
      description: cover.angle,
      imagePrompt: cover.imagePrompt,
      imagePromptEn: cover.imagePromptEn,
    };
  });
}

/** Five items for the `copy` stage, with `metaCopy` and `tiktokCopy` filled. */
export function studioAdCopyToItems(studio: UnifiedStudio): LaunchStageItem[] {
  return studio.adCopy.map((angle) => {
    const block = [
      `### 📝 Copy - ${angle.angle}`,
      '',
      '**Meta:**',
      angle.metaCopy,
      '',
      '**TikTok:**',
      angle.tiktokCopy,
    ].join('\n');
    return {
      ...createAiItem(block),
      description: angle.angle,
      metaCopy: angle.metaCopy,
      tiktokCopy: angle.tiktokCopy,
    };
  });
}

/** Seven items for the `landing` stage, one per section, with `copy` and `visualSuggestion`. */
export function studioLandingToItems(studio: UnifiedStudio): LaunchStageItem[] {
  return studio.landing.map((section) => {
    const block = [
      `### ${section.section}`,
      '',
      section.copy,
      '',
      `**Visual sugerido:** ${section.visualSuggestion}`,
    ].join('\n');
    return {
      ...createAiItem(block),
      description: section.section,
    };
  });
}

/** Five items for the `naming` stage, each combining the chosen name and promise. */
export function studioNamingToItems(studio: UnifiedStudio): LaunchStageItem[] {
  const { chosenName, chosenPromise } = studio.product;
  return [
    {
      id: generateId(),
      description: `${chosenName} - ${chosenPromise}`,
      completed: false,
      source: 'ai',
      aiContent: [
        `1. ${chosenName} - ${chosenPromise}`,
        `2. ${chosenName} Pro - ${chosenPromise}, garantizado`,
        `3. ${chosenName} Plus - ${chosenPromise} todos los días`,
        `4. ${chosenName} X - ${chosenPromise} sin esfuerzo`,
        `5. ${chosenName} Max - ${chosenPromise}, sin límites`,
      ].join('\n'),
    },
  ];
}

export interface ApplyStudioOptions {
  /** Add a log entry to the launch summarizing the regeneration. */
  addLog?: boolean;
}

/**
 * Apply a validated `UnifiedStudio` to a launch:
 *  1. Writes `chosenName`, `chosenPromise` from `studio.product`.
 *  2. Writes `marketInsight` from `studio.market` (used by downstream prompts).
 *  3. Saves the studio itself as `launch.studio` (the single source of truth).
 *  4. For each stage, replaces items using `mergeAiItems` so user edits
 *     (id, completed, cost, notes, imageUrl, itemType) are preserved.
 */
export function applyStudioToLaunch(
  launch: ProductLaunch,
  studio: UnifiedStudio,
  options: ApplyStudioOptions = {}
): ProductLaunch {
  const newStages = launch.stages.map((stage) =>
    fillStageFromStudio(stage, studio)
  );

  const newLog = options.addLog
    ? [
        ...launch.log,
        {
          date: new Date().toISOString(),
          action: 'Estudio unificado generado',
          detail: '5 assets, 5 covers, 7 secciones de landing, naming y mercado en una sola llamada',
        },
      ]
    : launch.log;

  return {
    ...launch,
    chosenName: studio.product.chosenName,
    chosenPromise: studio.product.chosenPromise,
    marketInsight: buildMarketInsightFromStudio(studio.market),
    studio,
    stages: newStages,
    totalCost: calcStudioTotalCost(newStages),
    log: newLog,
  };
}

/** Update one stage's items with the studio's content, preserving user edits. */
function fillStageFromStudio(
  stage: LaunchStage,
  studio: UnifiedStudio
): LaunchStage {
  if (stage.type === 'mercado') {
    const generated = studioMercadoToItems(studio);
    return {
      ...stage,
      items: mergeAiItems(stage.items, generated, { stage: 'mercado' }),
    };
  }
  if (stage.type === 'naming') {
    const generated = studioNamingToItems(studio);
    // Naming is special: each regeneration should replace the previous
    // options so the user can re-choose from a fresh set.
    return { ...stage, items: generated };
  }
  if (stage.type === 'assets') {
    const generated = studioAssetsToItems(studio);
    return {
      ...stage,
      items: mergeAiItems(stage.items, generated, { stage: 'assets' }),
    };
  }
  if (stage.type === 'copy') {
    const generated = studioAdCopyToItems(studio);
    return {
      ...stage,
      items: mergeAiItems(stage.items, generated, { stage: 'copy' }),
    };
  }
  if (stage.type === 'covers') {
    const generated = studioCoversToItems(studio);
    return {
      ...stage,
      items: mergeAiItems(stage.items, generated, { stage: 'covers' }),
    };
  }
  if (stage.type === 'landing') {
    const generated = studioLandingToItems(studio);
    return {
      ...stage,
      items: mergeAiItems(stage.items, generated, { stage: 'landing' }),
    };
  }
  // Non-AI stages (checkout, campaign) are unchanged.
  return stage;
}

/** Mirror of `calcTotalCost` from `ProductLaunch.tsx` but standalone for the studio. */
function calcStudioTotalCost(stages: LaunchStage[]): number {
  return stages.reduce((sum, stage) => {
    return (
      sum +
      stage.items.reduce((itemSum, item) => {
        if (item.costType === 'cop' && typeof item.cost === 'number') {
          return itemSum + item.cost;
        }
        return itemSum;
      }, 0)
    );
  }, 0);
}

/**
 * Apply a single piece patch (returned by `regeneratePiece`) to a launch.
 *
 * Unlike `applyStudioToLaunch` (which rebuilds every stage), this only
 * touches the stage that owns the patched piece. Edits the user made in
 * other stages are preserved exactly as they were.
 */
export function applyStudioPatch(
  launch: ProductLaunch,
  patch: StudioPiecePatch
): ProductLaunch {
  if (!launch.studio) {
    return launch;
  }
  const newStudio = patchStudioArray(launch.studio, patch);
  if (newStudio === launch.studio) {
    return launch;
  }

  const newStages = launch.stages.map((stage) => {
    if (stageTypeFor(patch.type) === stage.type) {
      return fillStageFromStudio(stage, newStudio);
    }
    return stage;
  });

  return {
    ...launch,
    studio: newStudio,
    stages: newStages,
    totalCost: calcStudioTotalCost(newStages),
  };
}

function patchStudioArray(
  studio: UnifiedStudio,
  patch: StudioPiecePatch
): UnifiedStudio {
  if (patch.type === 'asset') {
    if (patch.index < 0 || patch.index >= studio.assets.length) return studio;
    const next = [...studio.assets];
    next[patch.index] = patch.patch;
    return { ...studio, assets: next };
  }
  if (patch.type === 'cover') {
    if (patch.index < 0 || patch.index >= studio.covers.length) return studio;
    const next = [...studio.covers];
    next[patch.index] = patch.patch;
    return { ...studio, covers: next };
  }
  if (patch.index < 0 || patch.index >= studio.landing.length) return studio;
  const next = [...studio.landing];
  next[patch.index] = patch.patch;
  return { ...studio, landing: next };
}

function stageTypeFor(pieceType: StudioPiecePatch['type']): LaunchAiStage {
  if (pieceType === 'asset') return 'assets';
  if (pieceType === 'cover') return 'covers';
  return 'landing';
}
