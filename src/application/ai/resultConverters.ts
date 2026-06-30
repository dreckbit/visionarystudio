import { LaunchAiStage, LaunchStageItem, MarketInsight } from '@/types';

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
  const title = trimmed.split('\n')[0].slice(0, 80);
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
  setIfPresent('verdict', extractFieldBlock(content, 'Estado'));
  setIfPresent('offerAngle', offerAngle);

  return insight;
}

export function marketResultToItems(content: string): LaunchStageItem[] {
  // Mercado is a single cohesive market intelligence report — don't split
  return createSingleItem(content);
}

export function assetsResultToItems(content: string): LaunchStageItem[] {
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
      return { ...base, description };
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
