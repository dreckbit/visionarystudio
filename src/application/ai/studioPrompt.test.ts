/**
 * Golden file test for the unified studio master prompt.
 *
 * Verifies that `public/ai-prompts/studio-completo.md` exists, is non-empty,
 * and contains the contractual pieces the model needs to produce a valid
 * `UnifiedStudio` JSON. This is a "schema for the prompt itself" — a meta-
 * guardrail so a prompt edit doesn't silently break the validator.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { COVER_ANGLES, LANDING_SECTIONS } from '@/types';

const PROMPT_PATH = resolve(__dirname, '../../../public/ai-prompts/studio-completo.md');

function readPrompt(): string {
  expect(
    existsSync(PROMPT_PATH),
    `Studio prompt not found at ${PROMPT_PATH}`
  ).toBe(true);
  return readFileSync(PROMPT_PATH, 'utf8');
}

describe('studio-completo.md — file presence', () => {
  it('exists at public/ai-prompts/studio-completo.md', () => {
    expect(existsSync(PROMPT_PATH)).toBe(true);
  });

  it('is non-empty (at least 500 chars)', () => {
    const content = readPrompt();
    expect(content.length).toBeGreaterThan(500);
  });
});

describe('studio-completo.md — placeholders', () => {
  // Every {{var}} that LaunchAiService.fillPrompt can inject should appear in
  // the prompt so the model can ground its output in the product context.
  const expectedPlaceholders = [
    'productName',
    'devDescription',
    'devReviews',
    'keywords',
    'needFulfilled',
    'sellingAngle',
    'offerType',
    'offerDetails',
    'sellPrice',
    'store',
    'country',
    'chosenName',
    'chosenPromise',
  ];

  it.each(expectedPlaceholders)('mentions the %s placeholder', (name) => {
    const content = readPrompt();
    expect(content).toContain(`{{${name}}}`);
  });
});

describe('studio-completo.md — schema definition', () => {
  it('defines schemaVersion: 1', () => {
    const content = readPrompt();
    expect(content).toMatch(/schemaVersion["\s:]+1/);
  });

  it('lists every product section field', () => {
    const content = readPrompt();
    for (const field of ['name', 'chosenName', 'chosenPromise']) {
      expect(content).toContain(field);
    }
  });

  it('lists every market section field', () => {
    const content = readPrompt();
    for (const field of [
      'painPoint',
      'dreamOutcome',
      'buyerAvatar',
      'strata',
      'localSlang',
      'fears',
      'objections',
      'marketAngle',
      'verdict',
    ]) {
      expect(content).toContain(field);
    }
  });

  it('lists every assets section field', () => {
    const content = readPrompt();
    for (const field of ['angle', 'scene', 'sampleContext', 'script']) {
      expect(content).toContain(field);
    }
  });

  it('lists every cover spec field', () => {
    const content = readPrompt();
    for (const field of ['angle', 'trigger', 'composition', 'headline', 'imagePrompt']) {
      expect(content).toContain(field);
    }
  });

  it('lists every landing section field', () => {
    const content = readPrompt();
    for (const field of ['section', 'copy', 'visualSuggestion']) {
      expect(content).toContain(field);
    }
  });
});

describe('studio-completo.md — enum coverage', () => {
  it('lists all five cover angles in the prompt', () => {
    const content = readPrompt();
    for (const angle of COVER_ANGLES) {
      expect(content).toContain(angle);
    }
  });

  it('lists all seven landing sections in the prompt', () => {
    const content = readPrompt();
    for (const section of LANDING_SECTIONS) {
      expect(content).toContain(section);
    }
  });

  it('enumerates the composition styles A through E', () => {
    const content = readPrompt();
    for (const style of ['A', 'B', 'C', 'D', 'E']) {
      expect(content).toContain(`composition`);
      // Each style should be mentioned at least once.
      expect(content).toContain(style);
    }
  });
});

describe('studio-completo.md — hard rules', () => {
  it('enforces 5 asset angles', () => {
    const content = readPrompt();
    expect(content).toMatch(/5\s*(á|á)ngulos?\s+de\s+assets/i);
  });

  it('enforces 5 covers', () => {
    const content = readPrompt();
    expect(content).toMatch(/5\s+covers/i);
  });

  it('enforces 7 landing sections', () => {
    const content = readPrompt();
    expect(content).toMatch(/7\s+secciones?\s+de\s+landing/i);
  });

  it('caps cover headline at 5 words', () => {
    const content = readPrompt();
    expect(content).toMatch(/M[ÁA]XIMO\s+5\s+palabras/i);
  });

  it('forbids markdown around the JSON', () => {
    const content = readPrompt();
    expect(content.toLowerCase()).toContain('json puro');
  });

  it('forbids greetings and farewells (modo silencioso)', () => {
    const content = readPrompt();
    expect(content.toLowerCase()).toContain('modo silencioso');
  });

  it('requires Spanish output', () => {
    const content = readPrompt();
    expect(content.toLowerCase()).toMatch(/idioma.*espa[ñn]ol/);
  });
});
