import { VisualIdentity } from '@/types';

export type VisualIdentityValidationError =
  | { kind: 'parse_error'; message: string }
  | { kind: 'not_an_object' }
  | { kind: 'missing_field'; path: string }
  | { kind: 'wrong_type'; path: string; expected: string; got: string }
  | { kind: 'empty_string'; path: string }
  | { kind: 'invalid_hex'; path: string; got: string }
  | { kind: 'wrong_length'; path: string; got: number; max: number };

export type VisualIdentityValidationResult =
  | { ok: true; visualIdentity: VisualIdentity }
  | { ok: false; error: VisualIdentityValidationError };

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function fail(error: VisualIdentityValidationError): VisualIdentityValidationResult {
  return { ok: false, error };
}

function needString(
  obj: unknown,
  path: string
): { ok: true; value: string } | { ok: false; error: VisualIdentityValidationError } {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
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
  if (v.trim().length === 0) {
    return { ok: false, error: { kind: 'empty_string', path } };
  }
  return { ok: true, value: v };
}

function needHex(
  obj: unknown,
  path: string
): { ok: true; value: string } | { ok: false; error: VisualIdentityValidationError } {
  const result = needString(obj, path);
  if (result.ok === false) return result;
  if (!HEX_COLOR_PATTERN.test(result.value)) {
    return {
      ok: false,
      error: { kind: 'invalid_hex', path, got: result.value },
    };
  }
  return { ok: true, value: result.value };
}

function validatePalette(
  raw: unknown
): { ok: true; palette: VisualIdentity['palette'] } | { ok: false; error: VisualIdentityValidationError } {
  if (raw === undefined || raw === null) {
    return { ok: false, error: { kind: 'missing_field', path: 'palette' } };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'palette', expected: 'object', got: typeOf(raw) },
    };
  }

  const prefixPath = (error: VisualIdentityValidationError): VisualIdentityValidationError => {
    if ('path' in error && typeof error.path === 'string') {
      return { ...error, path: `palette.${error.path}` };
    }
    return error;
  };

  const primary = needHex(raw, 'primary');
  if (primary.ok === false) return { ok: false, error: prefixPath(primary.error) };
  const secondary = needHex(raw, 'secondary');
  if (secondary.ok === false) return { ok: false, error: prefixPath(secondary.error) };
  const accent = needHex(raw, 'accent');
  if (accent.ok === false) return { ok: false, error: prefixPath(accent.error) };
  const text = needHex(raw, 'text');
  if (text.ok === false) return { ok: false, error: prefixPath(text.error) };

  return {
    ok: true,
    palette: {
      primary: primary.value,
      secondary: secondary.value,
      accent: accent.value,
      text: text.value,
    },
  };
}

function validateTypography(
  raw: unknown
): { ok: true; typography: VisualIdentity['typography'] } | { ok: false; error: VisualIdentityValidationError } {
  if (raw === undefined || raw === null) {
    return { ok: false, error: { kind: 'missing_field', path: 'typography' } };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'typography', expected: 'object', got: typeOf(raw) },
    };
  }

  const prefixPath = (error: VisualIdentityValidationError): VisualIdentityValidationError => {
    if ('path' in error && typeof error.path === 'string') {
      return { ...error, path: `typography.${error.path}` };
    }
    return error;
  };

  const display = needString(raw, 'display');
  if (display.ok === false) return { ok: false, error: prefixPath(display.error) };
  const body = needString(raw, 'body');
  if (body.ok === false) return { ok: false, error: prefixPath(body.error) };

  return {
    ok: true,
    typography: {
      display: display.value,
      body: body.value,
    },
  };
}

function validateStyle(
  raw: unknown
): { ok: true; style: string } | { ok: false; error: VisualIdentityValidationError } {
  if (raw === undefined || raw === null) {
    return { ok: false, error: { kind: 'missing_field', path: 'style' } };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'style', expected: 'string', got: typeOf(raw) },
    };
  }
  if (raw.trim().length === 0) {
    return { ok: false, error: { kind: 'empty_string', path: 'style' } };
  }
  const words = wordCount(raw);
  if (words > 3) {
    return { ok: false, error: { kind: 'wrong_length', path: 'style', got: words, max: 3 } };
  }
  return { ok: true, style: raw.trim() };
}

function validateVisualAvatar(
  raw: unknown
): { ok: true; visualAvatar: string } | { ok: false; error: VisualIdentityValidationError } {
  if (raw === undefined || raw === null) {
    return { ok: false, error: { kind: 'missing_field', path: 'visualAvatar' } };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      error: { kind: 'wrong_type', path: 'visualAvatar', expected: 'string', got: typeOf(raw) },
    };
  }
  if (raw.trim().length === 0) {
    return { ok: false, error: { kind: 'empty_string', path: 'visualAvatar' } };
  }
  return { ok: true, visualAvatar: raw.trim() };
}

export function parseAndValidateVisualIdentity(input: unknown): VisualIdentityValidationResult {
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

  if (root === null || typeof root !== 'object' || Array.isArray(root)) {
    return fail({ kind: 'not_an_object' });
  }

  const r = root as Record<string, unknown>;

  const visualIdentityWrapper = r.visualIdentity;
  if (visualIdentityWrapper === undefined || visualIdentityWrapper === null) {
    return fail({ kind: 'missing_field', path: 'visualIdentity' });
  }
  if (typeof visualIdentityWrapper !== 'object' || Array.isArray(visualIdentityWrapper)) {
    return fail({
      kind: 'wrong_type',
      path: 'visualIdentity',
      expected: 'object',
      got: typeOf(visualIdentityWrapper),
    });
  }

  const v = visualIdentityWrapper as Record<string, unknown>;

  const palette = validatePalette(v.palette);
  if (palette.ok === false) return fail(palette.error);

  const typography = validateTypography(v.typography);
  if (typography.ok === false) return fail(typography.error);

  const style = validateStyle(v.style);
  if (style.ok === false) return fail(style.error);

  const visualAvatar = validateVisualAvatar(v.visualAvatar);
  if (visualAvatar.ok === false) return fail(visualAvatar.error);

  return {
    ok: true,
    visualIdentity: {
      palette: palette.palette,
      typography: typography.typography,
      style: style.style,
      visualAvatar: visualAvatar.visualAvatar,
    },
  };
}

/** Human-readable error message from a visual identity validation failure. */
export function formatVisualIdentityError(error: VisualIdentityValidationError): string {
  switch (error.kind) {
    case 'parse_error':
      return `JSON inválido (${error.message})`;
    case 'not_an_object':
      return 'la respuesta no es un objeto JSON';
    case 'missing_field':
      return `falta el campo "${error.path}"`;
    case 'wrong_type':
      return `tipo incorrecto en "${error.path}": se esperaba ${error.expected}, se recibió ${error.got}`;
    case 'empty_string':
      return `string vacío en "${error.path}"`;
    case 'invalid_hex':
      return `color HEX inválido en "${error.path}": "${error.got}"`;
    case 'wrong_length':
      return `longitud incorrecta en "${error.path}": ${error.got} (máx ${error.max})`;
    default: {
      const _exhaustive: never = error;
      return 'error desconocido';
    }
  }
}
