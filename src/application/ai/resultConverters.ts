import { LaunchStageItem } from '@/types';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

function splitByHeaders(content: string): string[] {
  // Split by markdown headers (## or ###) while keeping the header text in each chunk
  const parts = content.split(/(?=^#{2,3}\s+.+$)/m).map(s => s.trim()).filter(Boolean);
  return parts.length >= 2 ? parts : [];
}

function splitByBullets(content: string): string[] {
  // Split by bullet points (- or *) or numbered items (1. , 2. )
  const lines = content.split('\n');
  const chunks: string[] = [];
  let current = '';

  for (const line of lines) {
    const isNewItem = /^\s*([-*]|\d+\.)\s+/.test(line);
    if (isNewItem) {
      if (current.trim()) {
        chunks.push(current.trim());
      }
      current = line.trim();
    } else {
      current += '\n' + line;
    }
  }
  if (current.trim()) {
    chunks.push(current.trim());
  }
  return chunks.length >= 2 ? chunks : [];
}

export function splitAiContent(content: string): LaunchStageItem[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  // Strategy 1: split by markdown headers
  let pieces = splitByHeaders(trimmed);

  // Strategy 2: if too few, split by bullets or numbers
  if (pieces.length < 2) {
    pieces = splitByBullets(trimmed);
  }

  // Fallback: single item with the whole content
  if (pieces.length < 2) {
    pieces = [trimmed];
  }

  return pieces.map(p => createAiItem(p));
}

export function marketResultToItems(content: string): LaunchStageItem[] {
  return splitAiContent(content);
}

export function videosResultToItems(content: string): LaunchStageItem[] {
  return splitAiContent(content);
}

export function coversResultToItems(content: string): LaunchStageItem[] {
  return splitAiContent(content);
}

export function landingResultToItems(content: string): LaunchStageItem[] {
  return splitAiContent(content);
}
