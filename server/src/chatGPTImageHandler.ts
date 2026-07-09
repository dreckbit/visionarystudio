/**
 * Pure helpers for proxying ChatGPT Image (GPT Image) generation requests.
 */

export interface ChatGPTImageInput {
  prompt: string;
  sourceImages?: string[];
  size?: string;
  quality?: string;
  outputFormat?: string;
  model?: string;
}

export interface ParsedDataUrl {
  mimeType: string;
  data: string;
}

export interface ChatGPTImageResponse {
  imageData: string;
  mimeType: string;
}

export const VALID_SIZES = ['1024x1024', '1024x1536', '1536x1024'];
export const VALID_QUALITIES = ['low', 'medium', 'high', 'auto'];
export const VALID_OUTPUT_FORMATS = ['png', 'webp', 'jpeg'];

export function parseDataUrl(dataUrl: string): ParsedDataUrl | null {
  const match = dataUrl.match(/^data:(.+?);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export function extensionFromMimeType(mimeType: string): string {
  const parts = mimeType.split('/');
  if (parts.length !== 2) return 'png';
  const subtype = parts[1];
  if (subtype === 'jpeg') return 'jpg';
  return subtype || 'png';
}

export function buildGenerationRequestBody(input: ChatGPTImageInput): {
  model: string;
  prompt: string;
  n: number;
  size: string;
  quality: string;
  output_format: string;
  response_format: 'b64_json';
} {
  return {
    model: input.model ?? 'gpt-image-2',
    prompt: input.prompt,
    n: 1,
    size: input.size ?? '1024x1024',
    quality: input.quality ?? 'low',
    output_format: input.outputFormat ?? 'png',
    response_format: 'b64_json',
  };
}

export function buildEditFormData(input: ChatGPTImageInput): FormData {
  const formData = new FormData();
  const dataUrl = input.sourceImages?.[0];
  if (!dataUrl) {
    throw new Error('Se requiere al menos una imagen de referencia para editar');
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed) {
    throw new Error('sourceImages[0] no es una data URL válida');
  }

  const buffer = Buffer.from(parsed.data, 'base64');
  const blob = new Blob([buffer], { type: parsed.mimeType });
  const extension = extensionFromMimeType(parsed.mimeType);

  formData.append('image', blob, `reference.${extension}`);
  formData.append('prompt', input.prompt);
  formData.append('model', input.model ?? 'gpt-image-2');
  formData.append('n', '1');
  formData.append('size', input.size ?? '1024x1024');
  formData.append('quality', input.quality ?? 'low');
  formData.append('output_format', input.outputFormat ?? 'png');
  formData.append('response_format', 'b64_json');

  return formData;
}

export function parseImageResponse(
  data: unknown,
  outputFormat: string
): ChatGPTImageResponse | null {
  const typed = data as {
    data?: { b64_json?: string; url?: string }[];
    error?: { message?: string };
  };

  const imageData = typed.data?.[0]?.b64_json ?? typed.data?.[0]?.url;
  if (!imageData) return null;

  const mimeType =
    outputFormat === 'jpeg'
      ? 'image/jpeg'
      : outputFormat === 'webp'
      ? 'image/webp'
      : 'image/png';

  return { imageData, mimeType };
}

export function validateChatGPTImageInput(input: ChatGPTImageInput): {
  ok: true;
} | { ok: false; error: string } {
  if (!input.prompt || typeof input.prompt !== 'string') {
    return { ok: false, error: 'El campo prompt es requerido' };
  }

  const size = input.size ?? '1024x1024';
  if (!VALID_SIZES.includes(size)) {
    return { ok: false, error: `size inválido. Valores válidos: ${VALID_SIZES.join(', ')}` };
  }

  const quality = input.quality ?? 'low';
  if (!VALID_QUALITIES.includes(quality)) {
    return { ok: false, error: `quality inválido. Valores válidos: ${VALID_QUALITIES.join(', ')}` };
  }

  const outputFormat = input.outputFormat ?? 'png';
  if (!VALID_OUTPUT_FORMATS.includes(outputFormat)) {
    return { ok: false, error: `outputFormat inválido. Valores válidos: ${VALID_OUTPUT_FORMATS.join(', ')}` };
  }

  return { ok: true };
}
