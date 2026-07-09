import 'dotenv/config';
import cors from 'cors';
import express, { Request, Response } from 'express';
import logger from './logger.js';
import {
  buildGeminiTextRequestBody,
  parseGeminiTextResponse,
  GeminiTextInput,
  GeminiApiResponse,
  GeminiRequestBuildError,
} from './geminiTextHandler.js';
import {
  buildGenerationRequestBody,
  buildEditFormData,
  parseImageResponse,
  validateChatGPTImageInput,
  ChatGPTImageInput,
} from './chatGPTImageHandler.js';

function formatBuildError(error: GeminiRequestBuildError): string {
  switch (error.kind) {
    case 'missing_user_prompt':
      return 'El campo userPrompt es requerido';
    case 'invalid_response_format':
      return 'responseFormat inválido. Valores válidos: json';
    case 'invalid_thinking_budget':
      return 'thinking.budgetTokens debe ser un número >= 0';
    case 'invalid_thinking_level':
      return "thinking.level inválido. Valores válidos: 'minimal', 'low', 'medium', 'high'";
    default: {
      const _exhaustive: never = error;
      return 'Solicitud inválida';
    }
  }
}

interface ProviderConfig {
  endpoint: string;
  apiKey: string | undefined;
  defaultModel: string;
}

const app = express();

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:3000'],
  })
);
app.use(express.json({ limit: '50mb' }));

function getProviderConfig(providerId: string): ProviderConfig {
  switch (providerId) {
    case 'nano-banana-pro':
      return {
        endpoint: 'https://api.nanobanana.pro/v1/chat/completions',
        apiKey: process.env.NANO_BANANA_API_KEY,
        defaultModel: 'nano-banana-pro',
      };
    case 'openai':
      return {
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: process.env.OPENAI_API_KEY,
        defaultModel: 'gpt-4o',
      };
    default:
      throw new Error('Proveedor no soportado');
  }
}

app.post('/api/ai/:providerId', async (req: Request, res: Response) => {
  const { providerId } = req.params;
  const { messages, model, temperature, maxTokens } = req.body;

  if (providerId !== 'nano-banana-pro' && providerId !== 'openai') {
    return res.status(400).json({ error: 'Proveedor no soportado' });
  }

  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: 'El campo messages debe ser un array' });
  }

  const config = getProviderConfig(providerId);

  if (!config.apiKey) {
    return res.status(500).json({ error: 'API key no configurada en el servidor' });
  }

  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: model ?? config.defaultModel,
        messages,
        temperature: temperature ?? 0.7,
        max_tokens: maxTokens ?? 4096,
      }),
    });

    const data = (await response.json()) as { error?: { message?: string } };

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || `Error del proveedor ${providerId}`,
      });
    }

    return res.json(data);
  } catch (err) {
    logger.error('Proxy error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Error de conexión con el proveedor de IA' });
  }
});

app.post('/api/ai/gemini-image/generate', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API key de Gemini no configurada en el servidor' });
  }

  const {
    prompt,
    sourceImages = [],
    aspectRatio = '4:5',
    imageSize = '1K',
    model = 'gemini-2.5-flash-image',
  } = req.body;

  const validRatios = ['16:9', '9:16', '4:3', '3:4', '5:4', '4:5', '1:1'];
  if (!validRatios.includes(aspectRatio)) {
    return res.status(400).json({ error: `aspectRatio inválido. Valores válidos: ${validRatios.join(', ')}` });
  }

  const validSizes = ['1K', '2K', '4K'];
  if (!validSizes.includes(imageSize)) {
    return res.status(400).json({ error: `imageSize inválido. Valores válidos: ${validSizes.join(', ')}` });
  }

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'El campo prompt es requerido' });
  }

  logger.info('[Gemini Image] Request:', {
    model,
    aspectRatio,
    imageSize,
    promptLength: prompt.length,
    promptPreview: prompt.slice(0, 500),
    referenceImageCount: sourceImages.length,
    apiKeyPresent: !!apiKey,
  });

  const input: { type: string; text?: string; mime_type?: string; data?: string }[] = [
    { type: 'text', text: prompt },
  ];

  for (const [idx, dataUrl] of sourceImages.entries()) {
    if (typeof dataUrl !== 'string') {
      return res.status(400).json({ error: `sourceImages[${idx}] debe ser un string` });
    }
    const match = dataUrl.match(/^data:(.+?);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: `sourceImages[${idx}] no es una data URL válida` });
    }
    input.push({ type: 'image', mime_type: match[1], data: match[2] });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/interactions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model,
          input,
          response_format: {
            type: 'image',
            aspect_ratio: aspectRatio,
            image_size: imageSize,
          },
        }),
      }
    );

    const data = (await response.json()) as {
      steps?: { type: string; content?: { type: string; text?: string; data?: string; mime_type?: string }[] }[];
      output_image?: { data?: string; mime_type?: string };
      error?: { message?: string };
    };

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'Error del proveedor Gemini',
      });
    }

    let imageData: string | undefined;
    let stepText: string | undefined;

    if (Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (step.type === 'model_output' && Array.isArray(step.content)) {
          const imageBlock = step.content.find((c) => c.type === 'image');
          const textBlock = step.content.find((c) => c.type === 'text');
          if (imageBlock?.data) {
            imageData = imageBlock.data;
          }
          if (textBlock?.text) {
            stepText = textBlock.text;
          }
          if (imageData) break;
        }
      }
    }

    if (!imageData && data.output_image?.data) {
      imageData = data.output_image.data;
    }

    logger.info('[Gemini Image] Response status:', response.status, 'has image?', !!imageData);

    if (!imageData) {
      return res.status(500).json({ error: 'No image data in provider response' });
    }

    return res.json({
      imageData,
      mimeType: data.output_image?.mime_type ?? 'image/png',
      stepText: stepText ?? null,
    });
  } catch (err) {
    logger.error('Gemini image proxy error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Error de conexión con Gemini' });
  }
});

app.post('/api/ai/chatgpt-image/generate', async (req: Request, res: Response) => {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API key de OpenAI no configurada en el servidor' });
  }

  const input = req.body as ChatGPTImageInput;

  const validation = validateChatGPTImageInput(input);
  if (!validation.ok) {
    return res.status(400).json({ error: validation.error });
  }

  const sourceImages = Array.isArray(input.sourceImages) ? input.sourceImages : [];

  logger.info('[ChatGPT Image] Request:', {
    model: input.model ?? 'gpt-image-2',
    size: input.size ?? '1024x1024',
    quality: input.quality ?? 'low',
    outputFormat: input.outputFormat ?? 'png',
    promptLength: input.prompt.length,
    promptPreview: input.prompt.slice(0, 500),
    referenceImageCount: sourceImages.length,
    apiKeyPresent: !!apiKey,
  });

  try {
    const outputFormat = input.outputFormat ?? 'png';
    let response;

    if (sourceImages.length > 0) {
      const formData = buildEditFormData(input);
      response = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: formData,
      });
    } else {
      response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(buildGenerationRequestBody(input)),
      });
    }

    const data = (await response.json()) as {
      data?: { b64_json?: string; url?: string }[];
      error?: { message?: string };
    };

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'Error del proveedor OpenAI',
      });
    }

    const parsed = parseImageResponse(data, outputFormat);
    logger.info('[ChatGPT Image] Response status:', response.status, 'has image?', !!parsed);

    if (!parsed) {
      return res.status(500).json({ error: 'No image data in provider response' });
    }

    return res.json(parsed);
  } catch (err) {
    logger.error('ChatGPT Image proxy error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Error de conexión con OpenAI' });
  }
});

app.post('/api/ai/gemini-text/generate', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;

  logger.info('[Gemini Text] API key present?', !!apiKey, 'key prefix:', apiKey ? apiKey.slice(0, 8) : 'none');
  logger.info('[Gemini Text] Received body:', JSON.stringify(req.body).slice(0, 500));

  if (!apiKey) {
    return res.status(500).json({ error: 'API key de Gemini no configurada en el servidor' });
  }

  const input = req.body as GeminiTextInput;
  const built = buildGeminiTextRequestBody(input, apiKey);
  if (!built.ok) {
    return res.status(400).json({ error: formatBuildError(built.error) });
  }

  const { body } = built;
  const model = input.model ?? 'gemini-3.1-pro-preview';

  try {
    logger.info('[Gemini Text] Request:', {
      model,
      userPromptLength: input.userPrompt?.length ?? 0,
      systemPromptLength: input.systemPrompt?.length ?? 0,
      imageCount: input.images?.length ?? 0,
      responseFormat: input.responseFormat ?? 'none',
      thinkingLevel: body.generationConfig.thinkingConfig?.thinkingLevel ?? null,
      thinkingBudget: body.generationConfig.thinkingConfig?.thinkingBudget ?? 0,
      includeThoughts: body.generationConfig.thinkingConfig?.includeThoughts ?? false,
    });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120000),
      }
    );

    logger.info('[Gemini Text] URL:', `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`);

    const rawText = await response.text();
    logger.info('[Gemini Text] Response status:', response.status, 'body preview:', rawText.slice(0, 1000));

    const data = JSON.parse(rawText) as GeminiApiResponse & {
      error?: { message?: string; code?: number | string; status?: string };
    };

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || `Error del proveedor Gemini (${response.status})`,
        geminiError: data.error,
      });
    }

    const parsed = parseGeminiTextResponse(data);
    return res.json({
      content: parsed.content,
      thoughts: parsed.thoughts,
      usage: parsed.usage,
    });
  } catch (err) {
    logger.error('[Gemini Text] Proxy error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Error de conexión con Gemini' });
  }
});

// Global error handler: never swallow 500 errors silently.
app.use((err: unknown, _req: Request, res: Response, _next: () => void) => {
  const message = err instanceof Error ? err.message : String(err);
  logger.error('[Server] Unhandled error:', message);
  res.status(500).json({ error: 'Internal server error', details: message });
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  logger.info('=================================');
  logger.info(`AI Proxy listening on port ${PORT}`);
  logger.info(`GEMINI_API_KEY present: ${Boolean(process.env.GEMINI_API_KEY)}`);
  logger.info('=================================');
});
