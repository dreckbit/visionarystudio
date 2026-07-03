/**
 * Unit tests for the pure functions in `geminiTextHandler.ts`.
 * Run with: `pnpm test` (uses `node --test --import tsx`).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeminiTextRequestBody,
  parseGeminiTextResponse,
} from './geminiTextHandler.js';

const FAKE_KEY = 'test-gemini-key-12345678';

describe('buildGeminiTextRequestBody', () => {
  describe('defaults', () => {
    it('uses temperature 0.7 and maxOutputTokens 4096 by default', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Hola' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(result.body.generationConfig.temperature, 0.7);
      assert.equal(result.body.generationConfig.maxOutputTokens, 4096);
    });

    it('does not set responseMimeType or thinkingConfig by default', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Hola' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(
        'responseMimeType' in result.body.generationConfig,
        false,
        'responseMimeType should not be set by default'
      );
      assert.equal(
        'thinkingConfig' in result.body.generationConfig,
        false,
        'thinkingConfig should not be set by default'
      );
    });

    it('wraps userPrompt in a user-role content part', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Hola mundo' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(result.body.contents.length, 1);
      assert.equal(result.body.contents[0].role, 'user');
      assert.equal(result.body.contents[0].parts.length, 1);
      assert.equal(result.body.contents[0].parts[0].text, 'Hola mundo');
    });

    it('attaches systemInstruction when systemPrompt is provided', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Hola', systemPrompt: 'Sos un asistente' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.deepEqual(result.body.systemInstruction, {
        parts: [{ text: 'Sos un asistente' }],
      });
    });

    it('omits systemInstruction when systemPrompt is missing', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Hola' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal('systemInstruction' in result.body, false);
    });

    it('appends base64 images as inlineData parts', () => {
      const result = buildGeminiTextRequestBody(
        {
          userPrompt: '¿Qué es esto?',
          images: [
            { type: 'base64', mimeType: 'image/png', data: 'AAA=' },
            { type: 'base64', mimeType: 'image/jpeg', data: 'BBB=' },
          ],
        },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      const parts = result.body.contents[0].parts;
      assert.equal(parts.length, 3);
      assert.deepEqual(parts[1], {
        inlineData: { mimeType: 'image/png', data: 'AAA=' },
      });
      assert.deepEqual(parts[2], {
        inlineData: { mimeType: 'image/jpeg', data: 'BBB=' },
      });
    });

    it('ignores images that are missing type/mimeType/data', () => {
      const result = buildGeminiTextRequestBody(
        {
          userPrompt: 'Hola',
          // @ts-expect-error testing malformed input
          images: [
            { type: 'base64' },
            { type: 'base64', mimeType: 'image/png' },
            { type: 'url', url: 'https://x.com/a.png' },
            null,
          ],
        },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      // Only the text part remains; all malformed images were skipped.
      assert.equal(result.body.contents[0].parts.length, 1);
    });
  });

  describe('responseFormat: "json"', () => {
    it('sets responseMimeType to application/json when requested', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Devolvé JSON', responseFormat: 'json' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(
        result.body.generationConfig.responseMimeType,
        'application/json'
      );
    });

    it('does not set responseMimeType when responseFormat is omitted', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'Markdown' },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(
        'responseMimeType' in result.body.generationConfig,
        false
      );
    });

    it('rejects unknown responseFormat values', () => {
      const result = buildGeminiTextRequestBody(
        // @ts-expect-error testing invalid value
        { userPrompt: 'x', responseFormat: 'xml' },
        FAKE_KEY
      );
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.error.kind, 'invalid_response_format');
      assert.equal(result.error.received, 'xml');
    });
  });

  describe('thinking config', () => {
    it('sets thinkingConfig with thinkingLevel when level is provided', () => {
      const result = buildGeminiTextRequestBody(
        {
          userPrompt: 'Pensá profundo',
          thinking: { level: 'high', includeThoughts: true },
        },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.deepEqual(result.body.generationConfig.thinkingConfig, {
        thinkingLevel: 'high',
        includeThoughts: true,
      });
    });

    it('prefers thinkingLevel over legacy thinkingBudget when both are provided', () => {
      const result = buildGeminiTextRequestBody(
        {
          userPrompt: 'x',
          thinking: { level: 'medium', budgetTokens: 4096 },
        },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.deepEqual(result.body.generationConfig.thinkingConfig, {
        thinkingLevel: 'medium',
      });
    });

    it('rejects invalid thinkingLevel values', () => {
      const result = buildGeminiTextRequestBody(
        // @ts-expect-error testing invalid value
        { userPrompt: 'x', thinking: { level: 'extreme' } },
        FAKE_KEY
      );
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.error.kind, 'invalid_thinking_level');
      assert.equal(result.error.received, 'extreme');
    });

    it('sets thinkingConfig with thinkingBudget when legacy budgetTokens is provided', () => {
      const result = buildGeminiTextRequestBody(
        {
          userPrompt: 'Pensá profundo',
          thinking: { budgetTokens: 4096, includeThoughts: true },
        },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.deepEqual(result.body.generationConfig.thinkingConfig, {
        thinkingBudget: 4096,
        includeThoughts: true,
      });
    });

    it('floors fractional thinkingBudget values', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'x', thinking: { budgetTokens: 1024.9 } },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(
        result.body.generationConfig.thinkingConfig?.thinkingBudget,
        1024
      );
    });

    it('omits includeThoughts unless explicitly true', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'x', thinking: { budgetTokens: 256 } },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(
        result.body.generationConfig.thinkingConfig?.includeThoughts,
        undefined
      );
    });

    it('accepts thinkingBudget: 0 (disabled thinking)', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'x', thinking: { budgetTokens: 0 } },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(
        result.body.generationConfig.thinkingConfig?.thinkingBudget,
        0
      );
    });

    it('rejects negative thinkingBudget', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'x', thinking: { budgetTokens: -1 } },
        FAKE_KEY
      );
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.error.kind, 'invalid_thinking_budget');
    });

    it('rejects NaN thinkingBudget', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: 'x', thinking: { budgetTokens: 'abc' as unknown as number } },
        FAKE_KEY
      );
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.error.kind, 'invalid_thinking_budget');
    });
  });

  describe('composes JSON + thinking', () => {
    it('produces both responseMimeType and thinkingConfig when both are requested', () => {
      const result = buildGeminiTextRequestBody(
        {
          userPrompt: 'Estudio completo',
          systemPrompt: 'Sos el Sistema Maestro',
          responseFormat: 'json',
          thinking: { level: 'high', includeThoughts: true },
          temperature: 0.4,
          maxTokens: 16000,
        },
        FAKE_KEY
      );
      assert.equal(result.ok, true);
      if (!result.ok) return;

      // generationConfig contains all four knobs.
      const gc = result.body.generationConfig;
      assert.equal(gc.temperature, 0.4);
      assert.equal(gc.maxOutputTokens, 16000);
      assert.equal(gc.responseMimeType, 'application/json');
      assert.deepEqual(gc.thinkingConfig, {
        thinkingLevel: 'high',
        includeThoughts: true,
      });

      // systemInstruction is still attached.
      assert.deepEqual(gc && result.body.systemInstruction, {
        parts: [{ text: 'Sos el Sistema Maestro' }],
      });
    });
  });

  describe('validation', () => {
    it('rejects empty userPrompt', () => {
      const result = buildGeminiTextRequestBody(
        { userPrompt: '' },
        FAKE_KEY
      );
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.error.kind, 'missing_user_prompt');
    });

    it('rejects non-string userPrompt', () => {
      const result = buildGeminiTextRequestBody(
        // @ts-expect-error testing invalid input
        { userPrompt: 123 },
        FAKE_KEY
      );
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.error.kind, 'missing_user_prompt');
    });
  });
});

describe('parseGeminiTextResponse', () => {
  it('extracts plain text from the first candidate', () => {
    const data = {
      candidates: [
        {
          content: {
            parts: [{ text: 'Hola mundo' }],
          },
        },
      ],
    };
    const result = parseGeminiTextResponse(data);
    assert.equal(result.content, 'Hola mundo');
    assert.equal(result.thoughts, null);
  });

  it('joins multiple text parts in order', () => {
    const data = {
      candidates: [
        {
          content: {
            parts: [{ text: 'Hola ' }, { text: 'mundo' }],
          },
        },
      ],
    };
    const result = parseGeminiTextResponse(data);
    assert.equal(result.content, 'Hola mundo');
  });

  it('separates thought parts from final text', () => {
    const data = {
      candidates: [
        {
          content: {
            parts: [
              { text: 'Pensando...', thought: true },
              { text: 'Más pensamiento', thought: true },
              { text: 'Respuesta final' },
            ],
          },
        },
      ],
    };
    const result = parseGeminiTextResponse(data);
    assert.equal(result.content, 'Respuesta final');
    assert.equal(result.thoughts, 'Pensando...\nMás pensamiento');
  });

  it('reports thoughtsTokens when present in usageMetadata', () => {
    const data = {
      candidates: [
        {
          content: { parts: [{ text: 'ok' }] },
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 50,
            totalTokenCount: 250,
            thoughtsTokenCount: 100,
          },
        },
      ],
    };
    const result = parseGeminiTextResponse(data);
    assert.equal(result.usage.promptTokens, 100);
    assert.equal(result.usage.completionTokens, 50);
    assert.equal(result.usage.totalTokens, 250);
    assert.equal(result.usage.thoughtsTokens, 100);
  });

  it('returns empty content and zero totalTokens on malformed payload', () => {
    const result = parseGeminiTextResponse({});
    assert.equal(result.content, '');
    assert.equal(result.thoughts, null);
    assert.equal(result.usage.totalTokens, 0);
  });

  it('ignores parts with non-string text', () => {
    const data = {
      candidates: [
        {
          content: {
            // @ts-expect-error testing malformed input
            parts: [{ text: 123 }, { text: 'real' }, {}],
          },
        },
      ],
    };
    const result = parseGeminiTextResponse(data);
    assert.equal(result.content, 'real');
  });
});
