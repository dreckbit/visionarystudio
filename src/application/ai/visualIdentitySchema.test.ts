import { describe, it, expect } from 'vitest';
import { parseAndValidateVisualIdentity, VisualIdentityValidationError } from './visualIdentitySchema';
import { VisualIdentity } from '@/types';

function errorOf(result: { ok: true; visualIdentity: VisualIdentity } | { ok: false; error: VisualIdentityValidationError }): VisualIdentityValidationError | null {
  return result.ok === false ? result.error : null;
}

function wrap(identity: VisualIdentity): { visualIdentity: VisualIdentity } {
  return { visualIdentity: identity };
}

function buildValidVisualIdentity(): VisualIdentity {
  return {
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
    visualAvatar: 'Una guía láser elegante sobre tela azul marino, líneas limpias y luz cálida.',
  };
}

describe('parseAndValidateVisualIdentity', () => {
  it('accepts a fully valid visual identity', () => {
    const result = parseAndValidateVisualIdentity(wrap(buildValidVisualIdentity()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visualIdentity.palette.primary).toBe('#1E40AF');
    expect(result.visualIdentity.style).toBe('Premium minimalista');
  });

  it('accepts a valid JSON string', () => {
    const result = parseAndValidateVisualIdentity(JSON.stringify(wrap(buildValidVisualIdentity())));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visualIdentity.typography.display).toBe('Montserrat');
  });

  it('rejects malformed JSON', () => {
    const error = errorOf(parseAndValidateVisualIdentity('{ not json'));
    expect(error?.kind).toBe('parse_error');
  });

  it('rejects non-object root', () => {
    const error = errorOf(parseAndValidateVisualIdentity(null));
    expect(error?.kind).toBe('not_an_object');
  });

  it('rejects missing visualIdentity wrapper', () => {
    const error = errorOf(parseAndValidateVisualIdentity(buildValidVisualIdentity()));
    expect(error?.kind).toBe('missing_field');
    expect((error as { path: string }).path).toBe('visualIdentity');
  });

  it('rejects missing palette', () => {
    const inner = { ...buildValidVisualIdentity() } as Record<string, unknown>;
    delete inner.palette;
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner as VisualIdentity)));
    expect(error?.kind).toBe('missing_field');
    expect((error as { path: string }).path).toBe('palette');
  });

  it('rejects missing primary color', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.palette = { ...inner.palette, primary: undefined } as unknown as typeof inner.palette;
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('missing_field');
    expect((error as { path: string }).path).toBe('palette.primary');
  });

  it('rejects invalid HEX color format', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.palette = { ...inner.palette, primary: 'blue' };
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('invalid_hex');
    expect((error as { path: string }).path).toBe('palette.primary');
  });

  it('rejects HEX color without hash', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.palette = { ...inner.palette, secondary: '1E40AF' };
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('invalid_hex');
  });

  it('rejects short HEX', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.palette = { ...inner.palette, accent: '#FAB' };
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('invalid_hex');
  });

  it('rejects long HEX', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.palette = { ...inner.palette, text: '#FAB FAB0' };
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('invalid_hex');
  });

  it('rejects missing typography', () => {
    const inner = { ...buildValidVisualIdentity() } as Record<string, unknown>;
    delete inner.typography;
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner as VisualIdentity)));
    expect(error?.kind).toBe('missing_field');
    expect((error as { path: string }).path).toBe('typography');
  });

  it('rejects empty display font', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.typography = { ...inner.typography, display: '   ' };
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('empty_string');
  });

  it('rejects style with more than 3 words', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.style = 'Premium minimalista con toque moderno';
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('wrong_length');
    expect((error as { path: string }).path).toBe('style');
    expect((error as { max: number }).max).toBe(3);
  });

  it('accepts style with exactly 3 words', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.style = 'Premium minimalista moderno';
    const result = parseAndValidateVisualIdentity(wrap(inner));
    expect(result.ok).toBe(true);
  });

  it('rejects empty visualAvatar', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.visualAvatar = '';
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner)));
    expect(error?.kind).toBe('empty_string');
  });

  it('rejects non-string style', () => {
    const inner = { ...buildValidVisualIdentity() } as Record<string, unknown>;
    inner.style = 123;
    const error = errorOf(parseAndValidateVisualIdentity(wrap(inner as VisualIdentity)));
    expect(error?.kind).toBe('wrong_type');
  });

  it('preserves lowercase HEX values', () => {
    const inner = { ...buildValidVisualIdentity() };
    inner.palette = { ...inner.palette, primary: '#1e40af' };
    const result = parseAndValidateVisualIdentity(wrap(inner));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visualIdentity.palette.primary).toBe('#1e40af');
  });
});
