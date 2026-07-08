/**
 * Unit tests for `chatGPTImageHandler.ts` helpers.
 * Run with: `pnpm test` (uses `node --test --import tsx`).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDataUrl,
  extensionFromMimeType,
  buildGenerationRequestBody,
  parseImageResponse,
  validateChatGPTImageInput,
  buildEditFormData,
  VALID_SIZES,
  VALID_QUALITIES,
  VALID_OUTPUT_FORMATS,
  ChatGPTImageInput,
} from './chatGPTImageHandler.js';

const pngDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/wcAAwAB/2qGbg4AAAAASUVORK5CYII=';

describe('parseDataUrl', () => {
  it('extracts mimeType and base64 data', () => {
    const result = parseDataUrl(pngDataUrl);
    assert.equal(result?.mimeType, 'image/png');
    assert.ok(result?.data.length > 0);
  });

  it('returns null for invalid data URLs', () => {
    assert.equal(parseDataUrl('not-a-data-url'), null);
    assert.equal(parseDataUrl('data:image/png;base64,'), null);
  });
});

describe('extensionFromMimeType', () => {
  it('maps common image mime types to extensions', () => {
    assert.equal(extensionFromMimeType('image/png'), 'png');
    assert.equal(extensionFromMimeType('image/jpeg'), 'jpg');
    assert.equal(extensionFromMimeType('image/webp'), 'webp');
  });

  it('falls back to png for malformed mime types', () => {
    assert.equal(extensionFromMimeType('invalid'), 'png');
  });
});

describe('buildGenerationRequestBody', () => {
  it('defaults to gpt-image-2, low quality and png', () => {
    const body = buildGenerationRequestBody({ prompt: 'a cat' });
    assert.equal(body.model, 'gpt-image-2');
    assert.equal(body.prompt, 'a cat');
    assert.equal(body.n, 1);
    assert.equal(body.size, '1024x1024');
    assert.equal(body.quality, 'low');
    assert.equal(body.output_format, 'png');
    assert.equal(body.response_format, 'b64_json');
  });

  it('respects overrides', () => {
    const body = buildGenerationRequestBody({
      prompt: 'a dog',
      model: 'gpt-image-1',
      size: '1536x1024',
      quality: 'high',
      outputFormat: 'webp',
    });
    assert.equal(body.model, 'gpt-image-1');
    assert.equal(body.size, '1536x1024');
    assert.equal(body.quality, 'high');
    assert.equal(body.output_format, 'webp');
  });
});

describe('buildEditFormData', () => {
  it('includes the reference image and prompt fields', () => {
    const formData = buildEditFormData({
      prompt: 'edit this',
      sourceImages: [pngDataUrl],
      size: '1024x1536',
      quality: 'medium',
      outputFormat: 'jpeg',
      model: 'gpt-image-2',
    });

    assert.equal(formData.get('prompt'), 'edit this');
    assert.equal(formData.get('model'), 'gpt-image-2');
    assert.equal(formData.get('n'), '1');
    assert.equal(formData.get('size'), '1024x1536');
    assert.equal(formData.get('quality'), 'medium');
    assert.equal(formData.get('output_format'), 'jpeg');
    assert.equal(formData.get('response_format'), 'b64_json');
    assert.ok(formData.get('image') instanceof Blob);
  });

  it('throws when no reference image is provided', () => {
    assert.throws(() => buildEditFormData({ prompt: 'x' }), /Se requiere al menos una imagen de referencia/);
  });

  it('throws for invalid data URLs', () => {
    assert.throws(() => buildEditFormData({ prompt: 'x', sourceImages: ['invalid'] }), /no es una data URL válida/);
  });
});

describe('parseImageResponse', () => {
  it('extracts b64_json from the first data item', () => {
    const result = parseImageResponse({ data: [{ b64_json: 'base64data' }] }, 'png');
    assert.equal(result?.imageData, 'base64data');
    assert.equal(result?.mimeType, 'image/png');
  });

  it('returns null when no image data is present', () => {
    assert.equal(parseImageResponse({ data: [] }, 'png'), null);
    assert.equal(parseImageResponse({}, 'png'), null);
  });

  it('maps output formats to mime types', () => {
    assert.equal(parseImageResponse({ data: [{ b64_json: 'x' }] }, 'jpeg')?.mimeType, 'image/jpeg');
    assert.equal(parseImageResponse({ data: [{ b64_json: 'x' }] }, 'webp')?.mimeType, 'image/webp');
  });
});

describe('validateChatGPTImageInput', () => {
  it('accepts valid input', () => {
    const result = validateChatGPTImageInput({ prompt: 'a cat' });
    assert.equal(result.ok, true);
  });

  it('rejects missing prompt', () => {
    const result = validateChatGPTImageInput({} as unknown as ChatGPTImageInput);
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.error, 'El campo prompt es requerido');
  });

  it('rejects invalid size', () => {
    const result = validateChatGPTImageInput({ prompt: 'x', size: '999x999' });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.ok(result.error.includes('size inválido'));
  });

  it('rejects invalid quality', () => {
    const result = validateChatGPTImageInput({ prompt: 'x', quality: 'ultra' });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.ok(result.error.includes('quality inválido'));
  });

  it('rejects invalid outputFormat', () => {
    const result = validateChatGPTImageInput({ prompt: 'x', outputFormat: 'gif' });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.ok(result.error.includes('outputFormat inválido'));
  });
});

export { VALID_SIZES, VALID_QUALITIES, VALID_OUTPUT_FORMATS };
