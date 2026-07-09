import { describe, it, expect } from 'vitest';
import { PromptVariableResolver } from './PromptVariableResolver';

describe('PromptVariableResolver', () => {
  const resolver = new PromptVariableResolver();

  it('replaces a flat variable with a string value', () => {
    const result = resolver.resolve('Hello {{name}}', { name: 'World' });
    expect(result).toBe('Hello World');
  });

  it('replaces a dot-notation variable with a nested value', () => {
    const result = resolver.resolve(
      'Primary: {{visualIdentity.palette.primary}}',
      {
        visualIdentity: {
          palette: {
            primary: '#3B82F6',
            secondary: '#10B981',
          },
        },
      }
    );
    expect(result).toBe('Primary: #3B82F6');
  });

  it('replaces multiple variables in the same template', () => {
    const result = resolver.resolve(
      '{{productName}} by {{visualIdentity.typography.display}}',
      {
        productName: 'LáserTrack',
        visualIdentity: {
          typography: {
            display: 'Montserrat',
            body: 'Inter',
          },
        },
      }
    );
    expect(result).toBe('LáserTrack by Montserrat');
  });

  it('falls back to an empty string for missing flat keys', () => {
    const result = resolver.resolve('Value: {{missing}}', {});
    expect(result).toBe('Value: ');
  });

  it('falls back to an empty string for missing dot-notation keys', () => {
    const result = resolver.resolve('Value: {{visualIdentity.missing}}', {
      visualIdentity: { palette: { primary: '#fff' } },
    });
    expect(result).toBe('Value: ');
  });

  it('supports deeply nested object traversal', () => {
    const result = resolver.resolve('Deep: {{a.b.c.d}}', {
      a: { b: { c: { d: 'found' } } },
    });
    expect(result).toBe('Deep: found');
  });

  it('supports array access by index', () => {
    const result = resolver.resolve('First: {{items.0}}', { items: ['one', 'two'] });
    expect(result).toBe('First: one');
  });

  it('returns an empty string when the parent value is null', () => {
    const result = resolver.resolve('Value: {{visualIdentity.palette.primary}}', {
      visualIdentity: null,
    });
    expect(result).toBe('Value: ');
  });

  it('returns an empty string when the parent value is undefined', () => {
    const result = resolver.resolve('Value: {{visualIdentity.palette.primary}}', {
      visualIdentity: undefined,
    });
    expect(result).toBe('Value: ');
  });

  it('preserves the template when no placeholders are present', () => {
    const result = resolver.resolve('Plain text', { name: 'Ignored' });
    expect(result).toBe('Plain text');
  });
});
