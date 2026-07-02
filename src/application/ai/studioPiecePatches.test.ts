/**
 * Tests for the per-piece patch validators used by `regeneratePiece`.
 */

import { describe, expect, it } from 'vitest';
import {
  parseAndValidateAssetPatch,
  parseAndValidateCoverPatch,
  parseAndValidateLandingPatch,
} from './studioSchema';

describe('parseAndValidateAssetPatch', () => {
  it('accepts a valid asset angle JSON string', () => {
    const json = JSON.stringify({
      angle: 'Emocional',
      scene: 'Familia feliz',
      sampleContext: 'Tono íntimo',
      script: '[corte] momentos que importan [fin]',
    });
    const result = parseAndValidateAssetPatch(json);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.patch.angle).toBe('Emocional');
    expect(result.patch.scene).toBe('Familia feliz');
  });

  it('accepts a valid asset angle object directly', () => {
    const result = parseAndValidateAssetPatch({
      angle: 'Beneficio Específico',
      scene: 's',
      sampleContext: 'c',
      script: 'p',
    });
    expect(result.ok).toBe(true);
  });

  it('rejects missing script', () => {
    const result = parseAndValidateAssetPatch({ angle: 'X', scene: 's', sampleContext: 'c' });
    expect(result.ok).toBe(false);
  });

  it('rejects empty angle', () => {
    const result = parseAndValidateAssetPatch({ angle: '', scene: 's', sampleContext: 'c', script: 'p' });
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('empty_string');
    }
  });

  it('returns parse_error for malformed JSON', () => {
    const result = parseAndValidateAssetPatch('{ broken');
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('parse_error');
    }
  });
});

describe('parseAndValidateCoverPatch', () => {
  it('accepts a valid cover spec JSON string', () => {
    const json = JSON.stringify({
      angle: 'Emocional',
      trigger: 'Familia',
      composition: 'B',
      headline: 'Momentos juntos',
      imagePrompt: 'Familia feliz en cocina',
    });
    const result = parseAndValidateCoverPatch(json);
    expect(result.ok).toBe(true);
    if (result.ok === true) {
      expect(result.patch.composition).toBe('B');
      expect(result.patch.headline).toBe('Momentos juntos');
    }
  });

  it('rejects an invalid angle', () => {
    const result = parseAndValidateCoverPatch({
      angle: 'Inventado',
      trigger: 't',
      composition: 'A',
      headline: 'uno',
      imagePrompt: 'p',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('invalid_enum');
    }
  });

  it('rejects a composition outside A–E', () => {
    const result = parseAndValidateCoverPatch({
      angle: 'Beneficio Específico',
      trigger: 't',
      composition: 'Z',
      headline: 'uno',
      imagePrompt: 'p',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('invalid_enum');
    }
  });

  it('rejects a headline with more than 5 words', () => {
    const result = parseAndValidateCoverPatch({
      angle: 'Beneficio Específico',
      trigger: 't',
      composition: 'A',
      headline: 'uno dos tres cuatro cinco seis',
      imagePrompt: 'p',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('wrong_length');
    }
  });

  it('reports the failing field path (covers[0].headline)', () => {
    const result = parseAndValidateCoverPatch({
      angle: 'Beneficio Específico',
      trigger: 't',
      composition: 'A',
      headline: 'uno dos tres cuatro cinco seis',
      imagePrompt: 'p',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false && result.error.kind === 'wrong_length') {
      expect(result.error.path).toBe('covers[0].headline');
    }
  });

  it('accepts an optional imagePromptEn', () => {
    const result = parseAndValidateCoverPatch({
      angle: 'Emocional',
      trigger: 't',
      composition: 'A',
      headline: 'uno dos',
      imagePrompt: 'p',
      imagePromptEn: 'p in English',
    });
    expect(result.ok).toBe(true);
    if (result.ok === true) {
      expect(result.patch.imagePromptEn).toBe('p in English');
    }
  });
});

describe('parseAndValidateLandingPatch', () => {
  it('accepts a valid landing section JSON string', () => {
    const json = JSON.stringify({
      section: 'Above the Fold',
      copy: 'Hero persuasivo',
      visualSuggestion: 'Foto del producto',
    });
    const result = parseAndValidateLandingPatch(json);
    expect(result.ok).toBe(true);
    if (result.ok === true) {
      expect(result.patch.section).toBe('Above the Fold');
    }
  });

  it('rejects a section not in LANDING_SECTIONS', () => {
    const result = parseAndValidateLandingPatch({
      section: 'Otra cosa',
      copy: 'c',
      visualSuggestion: 'v',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.error.kind).toBe('invalid_enum');
    }
  });

  it('rejects missing visualSuggestion', () => {
    const result = parseAndValidateLandingPatch({
      section: 'Above the Fold',
      copy: 'c',
    });
    expect(result.ok).toBe(false);
  });

  it('reports the failing field path (landing[0].section)', () => {
    const result = parseAndValidateLandingPatch({
      section: 'Otra cosa',
      copy: 'c',
      visualSuggestion: 'v',
    });
    expect(result.ok).toBe(false);
    if (result.ok === false && result.error.kind === 'invalid_enum') {
      expect(result.error.path).toBe('landing[0].section');
    }
  });
});
