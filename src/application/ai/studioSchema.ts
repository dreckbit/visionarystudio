/**
 * Schema validator for the unified studio JSON.
 *
 * The model is asked to return a single document that follows the
 * `UnifiedStudio` shape (see `src/types.ts`). The provider does not
 * guarantee strict schema conformance, so we validate on the client
 * with a lightweight, dependency-free validator that returns a
 * discriminated union so callers can fail loudly and never silently
 * degrade the launch.
 */

import {
  COPY_ANGLES,
  COVER_ANGLES,
  LANDING_SECTIONS,
  type CompositionStyle,
  type CoverAngle,
  type LandingSectionKey,
  type MarketInsight,
  type StudioAdCopyAngle,
  type StudioAssetAngle,
  type StudioCoverSpec,
  type StudioLandingSection,
  type StudioPiecePatch,
  type UnifiedStudio,
} from '@/types';

const COMPOSITION_STYLES: readonly CompositionStyle[] = [
  'A',
  'B',
  'C',
  'D',
  'E',
] as const;

export type StudioValidationError =
  | { kind: 'not_an_object' }
  | { kind: 'missing_field'; path: string }
  | { kind: 'wrong_type'; path: string; expected: string; got: string }
  | { kind: 'invalid_enum'; path: string; value: string; allowed: string[] }
  | { kind: 'empty_string'; path: string }
  | { kind: 'wrong_length'; path: string; got: number; min?: number; max?: number }
  | { kind: 'wrong_count'; path: string; got: number; expected: number }
  | { kind: 'unsupported_schema_version'; got: number }
  | { kind: 'parse_error'; message: string };

export type StudioValidationResult =
  | { ok: true; studio: UnifiedStudio }
  | { ok: false; error: StudioValidationError };

/** Internal helper: sub-validators share the error shape with the top-level result. */
type FieldResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: StudioValidationError };

/** Type guard so TS can narrow `FieldResult<T>` after a `!r.ok` check. */
function isFieldError<T>(
  r: FieldResult<T>
): r is { ok: false; error: StudioValidationError } {
  return r.ok === false;
}

/** Build a top-level failure result from a sub-validator's error. */
function fail(error: StudioValidationError): StudioValidationResult {
  return { ok: false, error };
}

/**
 * Parse a string or already-parsed object into a `UnifiedStudio`.
 * Use this right after the AI call so downstream code only ever
 * receives a validated, fully-typed document.
 */
export function parseAndValidateStudio(input: unknown): StudioValidationResult {
  let root: unknown;
  if (typeof input === 'string') {
    try {
      root = JSON.parse(input);
    } catch (err) {
      return {
        ok: false,
        error: {
          kind: 'parse_error',
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  } else {
    root = input;
  }

  return validateStudio(root);
}

export function validateStudio(root: unknown): StudioValidationResult {
  if (root === null || typeof root !== 'object' || Array.isArray(root)) {
    return { ok: false, error: { kind: 'not_an_object' } };
  }

  const r = root as Record<string, unknown>;

  const version = r.schemaVersion;
  if (version !== 1) {
    return {
      ok: false,
      error: {
        kind: 'unsupported_schema_version',
        got: typeof version === 'number' ? version : -1,
      },
    };
  }

  const product = validateProduct(r.product);
  if (isFieldError(product)) return fail(product.error);

  const market = validateMarket(r.market);
  if (isFieldError(market)) return fail(market.error);

  const assets = validateAssets(r.assets);
  if (isFieldError(assets)) return fail(assets.error);

  const adCopy = validateAdCopy(r.adCopy);
  if (isFieldError(adCopy)) return fail(adCopy.error);

  const covers = validateCovers(r.covers);
  if (isFieldError(covers)) return fail(covers.error);

  const landing = validateLanding(r.landing);
  if (isFieldError(landing)) return fail(landing.error);

  return {
    ok: true,
    studio: {
      schemaVersion: 1,
      product: product.value,
      market: market.value,
      assets: assets.value,
      adCopy: adCopy.value,
      covers: covers.value,
      landing: landing.value,
    },
  };
}

/* ───────────────────────── helpers ───────────────────────── */

function needString(
  obj: unknown,
  path: string,
  opts: { allowEmpty?: boolean } = {}
): FieldResult<string> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path, expected: 'object', got: typeOf(obj) },
    };
  }
  const v = (obj as Record<string, unknown>)[path];
  if (v === undefined || v === null) {
    return { ok: false, error: { kind: 'missing_field', path } };
  }
  if (typeof v !== 'string') {
    return {
      ok: false,
      error: { kind: 'wrong_type', path, expected: 'string', got: typeOf(v) },
    };
  }
  if (!opts.allowEmpty && v.trim().length === 0) {
    return { ok: false, error: { kind: 'empty_string', path } };
  }
  return { ok: true, value: v };
}

function needStringArray(
  obj: unknown,
  path: string,
  opts: { minItems?: number; maxItems?: number } = {}
): FieldResult<string[]> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path, expected: 'object', got: typeOf(obj) },
    };
  }
  const v = (obj as Record<string, unknown>)[path];
  if (v === undefined || v === null) {
    return { ok: false, error: { kind: 'missing_field', path } };
  }
  if (!Array.isArray(v)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path, expected: 'string[]', got: typeOf(v) },
    };
  }
  for (let i = 0; i < v.length; i += 1) {
    if (typeof v[i] !== 'string') {
      return {
        ok: false,
        error: {
          kind: 'wrong_type',
          path: `${path}[${i}]`,
          expected: 'string',
          got: typeOf(v[i]),
        },
      };
    }
  }
  const out = v as string[];
  if (opts.minItems !== undefined && out.length < opts.minItems) {
    return {
      ok: false,
      error: { kind: 'wrong_count', path, got: out.length, expected: opts.minItems },
    };
  }
  if (opts.maxItems !== undefined && out.length > opts.maxItems) {
    return {
      ok: false,
      error: { kind: 'wrong_count', path, got: out.length, expected: opts.maxItems },
    };
  }
  return { ok: true, value: out };
}


function prefixPath(error: StudioValidationError, prefix: string): StudioValidationError {
  if ('path' in error && typeof error.path === 'string') {
    return { ...error, path: `${prefix}.${error.path}` };
  }
  return error;
}

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

/* ───────────────────────── section validators ───────────────────────── */

function validateProduct(raw: unknown): FieldResult<UnifiedStudio['product']> {
  const name = needString(raw, 'name');
  if (isFieldError(name)) return name;
  const chosenName = needString(raw, 'chosenName');
  if (isFieldError(chosenName)) return chosenName;
  const chosenPromise = needString(raw, 'chosenPromise');
  if (isFieldError(chosenPromise)) return chosenPromise;
  return {
    ok: true,
    value: {
      name: name.value,
      chosenName: chosenName.value,
      chosenPromise: chosenPromise.value,
    },
  };
}

function validateMarket(raw: unknown): FieldResult<UnifiedStudio['market']> {
  const painPoint = needString(raw, 'painPoint');
  if (isFieldError(painPoint)) return painPoint;
  const dreamOutcome = needString(raw, 'dreamOutcome');
  if (isFieldError(dreamOutcome)) return dreamOutcome;
  const buyerAvatar = needString(raw, 'buyerAvatar');
  if (isFieldError(buyerAvatar)) return buyerAvatar;
  const strata = needString(raw, 'strata');
  if (isFieldError(strata)) return strata;
  const marketAngle = needString(raw, 'marketAngle');
  if (isFieldError(marketAngle)) return marketAngle;
  const verdict = needString(raw, 'verdict');
  if (isFieldError(verdict)) return verdict;
  const localSlang = needStringArray(raw, 'localSlang', { minItems: 1 });
  if (isFieldError(localSlang)) return localSlang;
  const fears = needStringArray(raw, 'fears', { minItems: 1 });
  if (isFieldError(fears)) return fears;
  const objections = needStringArray(raw, 'objections', { minItems: 1 });
  if (isFieldError(objections)) return objections;
  return {
    ok: true,
    value: {
      painPoint: painPoint.value,
      dreamOutcome: dreamOutcome.value,
      buyerAvatar: buyerAvatar.value,
      strata: strata.value,
      localSlang: localSlang.value,
      fears: fears.value,
      objections: objections.value,
      marketAngle: marketAngle.value,
      verdict: verdict.value,
    },
  };
}

/** Receives the raw `assets` value and validates it as an array of 5 angles. */
function validateAssets(raw: unknown): FieldResult<UnifiedStudio['assets']> {
  const arrResult = expectArray(raw, 'assets', 5);
  if (isFieldError(arrResult)) return arrResult;
  const out: UnifiedStudio['assets'] = [];
  for (let i = 0; i < arrResult.value.length; i += 1) {
    const item = arrResult.value[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return {
        ok: false,
        error: { kind: 'wrong_type', path: `assets[${i}]`, expected: 'object', got: typeOf(item) },
      };
    }
    const angle = needString(item, 'angle');
    if (isFieldError(angle)) return { ok: false, error: prefixPath(angle.error, `assets[${i}]`) };
    const scene = needString(item, 'scene');
    if (isFieldError(scene)) return { ok: false, error: prefixPath(scene.error, `assets[${i}]`) };
    const sampleContext = needString(item, 'sampleContext');
    if (isFieldError(sampleContext)) return { ok: false, error: prefixPath(sampleContext.error, `assets[${i}]`) };
    const script = needString(item, 'script');
    if (isFieldError(script)) return { ok: false, error: prefixPath(script.error, `assets[${i}]`) };
    out.push({
      angle: angle.value,
      scene: scene.value,
      sampleContext: sampleContext.value,
      script: script.value,
    });
  }
  return { ok: true, value: out };
}

/** Receives the raw `adCopy` value and validates it as an array of 5 canonical angles. */
export function validateAdCopy(raw: unknown): FieldResult<UnifiedStudio['adCopy']> {
  const arrResult = expectArray(raw, 'adCopy', 5);
  if (isFieldError(arrResult)) return arrResult;
  const out: UnifiedStudio['adCopy'] = [];
  const seenAngles = new Set<CoverAngle>();
  for (let i = 0; i < arrResult.value.length; i += 1) {
    const item = arrResult.value[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return {
        ok: false,
        error: { kind: 'wrong_type', path: `adCopy[${i}]`, expected: 'object', got: typeOf(item) },
      };
    }
    const angle = needString(item, 'angle');
    if (isFieldError(angle)) return { ok: false, error: prefixPath(angle.error, `adCopy[${i}]`) };
    if (!COPY_ANGLES.includes(angle.value as CoverAngle)) {
      return {
        ok: false,
        error: {
          kind: 'invalid_enum',
          path: `adCopy[${i}].angle`,
          value: angle.value,
          allowed: [...COPY_ANGLES],
        },
      };
    }
    const typedAngle = angle.value as CoverAngle;
    if (seenAngles.has(typedAngle)) {
      return {
        ok: false,
        error: { kind: 'wrong_count', path: `adCopy[${i}].angle`, got: 2, expected: 1 },
      };
    }
    seenAngles.add(typedAngle);

    const metaCopy = needString(item, 'metaCopy');
    if (isFieldError(metaCopy)) return { ok: false, error: prefixPath(metaCopy.error, `adCopy[${i}]`) };
    const tiktokCopy = needString(item, 'tiktokCopy');
    if (isFieldError(tiktokCopy)) return { ok: false, error: prefixPath(tiktokCopy.error, `adCopy[${i}]`) };

    out.push({
      angle: typedAngle,
      metaCopy: metaCopy.value,
      tiktokCopy: tiktokCopy.value,
    });
  }
  return { ok: true, value: out };
}

/** Receives the raw `covers` value and validates it as an array of 5 cover specs. */
function validateCovers(raw: unknown): FieldResult<UnifiedStudio['covers']> {
  const arrResult = expectArray(raw, 'covers', 5);
  if (isFieldError(arrResult)) return arrResult;
  const out: UnifiedStudio['covers'] = [];
  const seenAngles = new Set<CoverAngle>();
  for (let i = 0; i < arrResult.value.length; i += 1) {
    const item = arrResult.value[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return {
        ok: false,
        error: { kind: 'wrong_type', path: `covers[${i}]`, expected: 'object', got: typeOf(item) },
      };
    }
    const validated = validateCoverItem(item, String(i));
    if (isFieldError(validated)) return validated;
    const cover = validated.value;
    if (seenAngles.has(cover.angle)) {
      return {
        ok: false,
        error: { kind: 'wrong_count', path: `covers[${i}].angle`, got: 2, expected: 1 },
      };
    }
    seenAngles.add(cover.angle);
    out.push(cover);
  }
  return { ok: true, value: out };
}

/** Validate a single cover item. `indexLabel` is the path prefix (e.g. "0" or "2"). */
function validateCoverItem(item: unknown, indexLabel: string): FieldResult<StudioCoverSpec> {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: `covers[${indexLabel}]`, expected: 'object', got: typeOf(item) },
    };
  }
  const angle = needString(item, 'angle');
  if (isFieldError(angle)) return { ok: false, error: prefixPath(angle.error, `covers[${indexLabel}]`) };
  if (!COVER_ANGLES.includes(angle.value as CoverAngle)) {
    return {
      ok: false,
      error: {
        kind: 'invalid_enum',
        path: `covers[${indexLabel}].angle`,
        value: angle.value,
        allowed: [...COVER_ANGLES],
      },
    };
  }
  const typedAngle = angle.value as CoverAngle;

  const trigger = needString(item, 'trigger');
  if (isFieldError(trigger)) return { ok: false, error: prefixPath(trigger.error, `covers[${indexLabel}]`) };

  const composition = needString(item, 'composition');
  if (isFieldError(composition)) return { ok: false, error: prefixPath(composition.error, `covers[${indexLabel}]`) };
  if (!COMPOSITION_STYLES.includes(composition.value as CompositionStyle)) {
    return {
      ok: false,
      error: {
        kind: 'invalid_enum',
        path: `covers[${indexLabel}].composition`,
        value: composition.value,
        allowed: [...COMPOSITION_STYLES],
      },
    };
  }

  const headline = needString(item, 'headline');
  if (isFieldError(headline)) return { ok: false, error: prefixPath(headline.error, `covers[${indexLabel}]`) };
  const wordCount = headline.value.trim().split(/\s+/).length;
  if (wordCount > 5) {
    return {
      ok: false,
      error: {
        kind: 'wrong_length',
        path: `covers[${indexLabel}].headline`,
        got: wordCount,
        max: 5,
      },
    };
  }

  const imagePrompt = needString(item, 'imagePrompt');
  if (isFieldError(imagePrompt)) return { ok: false, error: prefixPath(imagePrompt.error, `covers[${indexLabel}]`) };

  const imagePromptEn = (item as Record<string, unknown>).imagePromptEn;
  if (imagePromptEn !== undefined && imagePromptEn !== null && typeof imagePromptEn !== 'string') {
    return {
      ok: false,
      error: {
        kind: 'wrong_type',
        path: `covers[${indexLabel}].imagePromptEn`,
        expected: 'string',
        got: typeOf(imagePromptEn),
      },
    };
  }

  return {
    ok: true,
    value: {
      angle: typedAngle,
      trigger: trigger.value,
      composition: composition.value as CompositionStyle,
      headline: headline.value,
      imagePrompt: imagePrompt.value,
      imagePromptEn: typeof imagePromptEn === 'string' ? imagePromptEn : undefined,
    },
  };
}

/** Receives the raw `landing` value and validates it as an array of 7 sections. */
function validateLanding(raw: unknown): FieldResult<UnifiedStudio['landing']> {
  const arrResult = expectArray(raw, 'landing', 7);
  if (isFieldError(arrResult)) return arrResult;
  const out: UnifiedStudio['landing'] = [];
  const seenSections = new Set<LandingSectionKey>();
  for (let i = 0; i < arrResult.value.length; i += 1) {
    const item = arrResult.value[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return {
        ok: false,
        error: { kind: 'wrong_type', path: `landing[${i}]`, expected: 'object', got: typeOf(item) },
      };
    }
    const validated = validateLandingItem(item, String(i));
    if (isFieldError(validated)) return validated;
    const section = validated.value;
    if (seenSections.has(section.section)) {
      return {
        ok: false,
        error: { kind: 'wrong_count', path: `landing[${i}].section`, got: 2, expected: 1 },
      };
    }
    seenSections.add(section.section);
    out.push(section);
  }
  return { ok: true, value: out };
}

/** Validate a single landing item. `indexLabel` is the path prefix (e.g. "0" or "6"). */
function validateLandingItem(item: unknown, indexLabel: string): FieldResult<StudioLandingSection> {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: `landing[${indexLabel}]`, expected: 'object', got: typeOf(item) },
    };
  }
  const section = needString(item, 'section');
  if (isFieldError(section)) return { ok: false, error: prefixPath(section.error, `landing[${indexLabel}]`) };
  if (!LANDING_SECTIONS.includes(section.value as LandingSectionKey)) {
    return {
      ok: false,
      error: {
        kind: 'invalid_enum',
        path: `landing[${indexLabel}].section`,
        value: section.value,
        allowed: [...LANDING_SECTIONS],
      },
    };
  }
  const typedSection = section.value as LandingSectionKey;

  const copy = needString(item, 'copy');
  if (isFieldError(copy)) return { ok: false, error: prefixPath(copy.error, `landing[${indexLabel}]`) };
  const visualSuggestion = needString(item, 'visualSuggestion');
  if (isFieldError(visualSuggestion)) return { ok: false, error: prefixPath(visualSuggestion.error, `landing[${indexLabel}]`) };

  return {
    ok: true,
    value: {
      section: typedSection,
      copy: copy.value,
      visualSuggestion: visualSuggestion.value,
    },
  };
}

/** Validate that `raw` is an array of exactly `expectedLength` elements. */
function expectArray(
  raw: unknown,
  path: string,
  expectedLength: number
): FieldResult<unknown[]> {
  if (raw === undefined || raw === null) {
    return { ok: false, error: { kind: 'missing_field', path } };
  }
  if (!Array.isArray(raw)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path, expected: 'array', got: typeOf(raw) },
    };
  }
  if (raw.length !== expectedLength) {
    return {
      ok: false,
      error: { kind: 'wrong_count', path, got: raw.length, expected: expectedLength },
    };
  }
  return { ok: true, value: raw as unknown[] };
}

/* ═══════════════════════════════════════════════════════
   MARKET STUDY VALIDATION
   ═══════════════════════════════════════════════════════ */

export type MarketStudyValidationResult =
  | { ok: true }
  | { ok: false; field: string };

export type NamingValidationResult =
  | { ok: true }
  | { ok: false; field: string };

export type CoversValidationResult =
  | { ok: true }
  | { ok: false; field: string };

/**
 * Validate the output of the market study stage.
 * The insight object must be non-empty and must contain a marketAngle.
 */
export function validateMarketStudyOutput(
  insight: MarketInsight
): MarketStudyValidationResult {
  if (!insight || Object.keys(insight).length === 0) {
    return { ok: false, field: 'marketInsight' };
  }
  if (typeof insight.marketAngle !== 'string' || insight.marketAngle.trim().length === 0) {
    return { ok: false, field: 'marketAngle' };
  }
  return { ok: true };
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Validate the output of the naming stage.
 * Exactly five options are required and each promise must be ≤ 7 words.
 */
export function validateNamingOutput(
  options: { name: string; promise: string }[]
): NamingValidationResult {
  if (!Array.isArray(options)) {
    return { ok: false, field: 'options' };
  }
  if (options.length !== 5) {
    return { ok: false, field: 'count' };
  }
  for (let i = 0; i < options.length; i += 1) {
    const opt = options[i];
    if (typeof opt.name !== 'string' || opt.name.trim().length === 0) {
      return { ok: false, field: `options[${i}].name` };
    }
    if (typeof opt.promise !== 'string' || opt.promise.trim().length === 0) {
      return { ok: false, field: `options[${i}].promise` };
    }
    if (wordCount(opt.promise) > 7) {
      return { ok: false, field: `options[${i}].promise` };
    }
  }
  return { ok: true };
}

/**
 * Validate the output of the dedicated covers stage.
 * Exactly five covers are required, each with a valid canonical angle,
 * composition A–E, a non-empty trigger, a headline of ≤ 5 words, and
 * bilingual image prompts (ES + EN).
 */
export function validateCoversOutput(
  covers: StudioCoverSpec[]
): CoversValidationResult {
  if (!Array.isArray(covers) || covers.length !== 5) {
    return { ok: false, field: 'count' };
  }
  for (let i = 0; i < covers.length; i += 1) {
    const cover = covers[i];
    if (!COVER_ANGLES.includes(cover.angle)) {
      return { ok: false, field: `covers[${i}].angle` };
    }
    if (
      typeof cover.trigger !== 'string' ||
      cover.trigger.trim().length === 0
    ) {
      return { ok: false, field: `covers[${i}].trigger` };
    }
    if (!COMPOSITION_STYLES.includes(cover.composition)) {
      return { ok: false, field: `covers[${i}].composition` };
    }
    if (
      typeof cover.headline !== 'string' ||
      cover.headline.trim().length === 0
    ) {
      return { ok: false, field: `covers[${i}].headline` };
    }
    if (wordCount(cover.headline) > 5) {
      return { ok: false, field: `covers[${i}].headline` };
    }
    if (
      typeof cover.imagePrompt !== 'string' ||
      cover.imagePrompt.trim().length === 0
    ) {
      return { ok: false, field: `covers[${i}].imagePrompt` };
    }
    if (
      typeof cover.imagePromptEn !== 'string' ||
      cover.imagePromptEn.trim().length === 0
    ) {
      return { ok: false, field: `covers[${i}].imagePromptEn` };
    }
  }
  return { ok: true };
}

/* ═══════════════════════════════════════════════════════
   PIECE PATCH VALIDATION (regeneración puntual de una pieza)
   ═══════════════════════════════════════════════════════ */

export type StudioPatchValidationResult<T> =
  | { ok: true; patch: T }
  | { ok: false; error: StudioValidationError };

/**
 * Validate the response from a `regeneratePiece` call for a single asset.
 * The model is asked to return JUST the asset object (not the whole studio).
 */
export function parseAndValidateAssetPatch(input: unknown): StudioPatchValidationResult<StudioAssetAngle> {
  let root: unknown;
  if (typeof input === 'string') {
    try {
      root = JSON.parse(input);
    } catch (err) {
      return {
        ok: false,
        error: {
          kind: 'parse_error',
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  } else {
    root = input;
  }

  const result = validateSingleAssetAngle(root);
  if (result.ok === false) return { ok: false, error: result.error };
  return { ok: true, patch: result.value };
}

/**
 * Validate the response from a `regeneratePiece` call for a single cover.
 */
export function parseAndValidateCoverPatch(input: unknown): StudioPatchValidationResult<StudioCoverSpec> {
  let root: unknown;
  if (typeof input === 'string') {
    try {
      root = JSON.parse(input);
    } catch (err) {
      return {
        ok: false,
        error: {
          kind: 'parse_error',
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  } else {
    root = input;
  }

  const result = validateSingleCoverSpec(root);
  if (result.ok === false) return { ok: false, error: result.error };
  return { ok: true, patch: result.value };
}

/**
 * Validate the response from a `regeneratePiece` call for a single landing section.
 */
export function parseAndValidateLandingPatch(input: unknown): StudioPatchValidationResult<StudioLandingSection> {
  let root: unknown;
  if (typeof input === 'string') {
    try {
      root = JSON.parse(input);
    } catch (err) {
      return {
        ok: false,
        error: {
          kind: 'parse_error',
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  } else {
    root = input;
  }

  const result = validateSingleLandingSection(root);
  if (result.ok === false) return { ok: false, error: result.error };
  return { ok: true, patch: result.value };
}

/* Single-piece validators (factored out so we can reuse the section rules
   without re-validating the count or the array shape). */

function validateSingleAssetAngle(raw: unknown): FieldResult<StudioAssetAngle> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'patch', expected: 'object', got: typeOf(raw) },
    };
  }
  const angle = needString(raw, 'angle');
  if (isFieldError(angle)) return angle;
  const scene = needString(raw, 'scene');
  if (isFieldError(scene)) return scene;
  const sampleContext = needString(raw, 'sampleContext');
  if (isFieldError(sampleContext)) return sampleContext;
  const script = needString(raw, 'script');
  if (isFieldError(script)) return script;
  return {
    ok: true,
    value: {
      angle: angle.value,
      scene: scene.value,
      sampleContext: sampleContext.value,
      script: script.value,
    },
  };
}

function validateSingleCoverSpec(raw: unknown): FieldResult<StudioCoverSpec> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'patch', expected: 'object', got: typeOf(raw) },
    };
  }
  // Use the per-item validator. We pass '0' as a path prefix so the error
  // paths match what `validateCovers` produces in the array case.
  return validateCoverItem(raw, '0');
}

function validateSingleLandingSection(raw: unknown): FieldResult<StudioLandingSection> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'patch', expected: 'object', got: typeOf(raw) },
    };
  }
  return validateLandingItem(raw, '0');
}

/** Strip a leading `name[i].` or `name[i]` prefix from a path. */
function stripArrayIndex(path: string): string {
  return path.replace(/^[a-zA-Z_]+\[\d+\]\.?/, '');
}

/** Discriminated validation entrypoint used by `regeneratePiece`. */
export function parseAndValidatePiecePatch(
  type: StudioPiecePatch['type'],
  input: unknown
): StudioPatchValidationResult<StudioPiecePatch['patch']> {
  if (type === 'asset') return parseAndValidateAssetPatch(input) as StudioPatchValidationResult<StudioPiecePatch['patch']>;
  if (type === 'cover') return parseAndValidateCoverPatch(input) as StudioPatchValidationResult<StudioPiecePatch['patch']>;
  return parseAndValidateLandingPatch(input) as StudioPatchValidationResult<StudioPiecePatch['patch']>;
}
