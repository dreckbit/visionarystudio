import 'dotenv/config';
import cors from 'cors';
import express, { Request, Response } from 'express';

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
app.use(express.json());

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
    console.error('Proxy error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Error de conexión con el proveedor de IA' });
  }
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`AI Proxy listening on port ${PORT}`);
});
