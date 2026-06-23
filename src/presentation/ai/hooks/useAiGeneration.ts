import { useState, useCallback } from 'react';
import { Analysis } from '@/types';
import { AppContainer } from '@/infrastructure/container';
import { AiError, AiProviderError } from '@/domain/ai/errors/AiError';

export interface UseAiGenerationOptions {
  container: AppContainer;
  analysis: Partial<Analysis>;
  price2x?: number;
  price3x?: number;
}

export interface UseAiGenerationResult {
  response: string;
  isLoading: boolean;
  error: AiError | null;
  generate: () => Promise<void>;
  clear: () => void;
}

export function useAiGeneration(options: UseAiGenerationOptions): UseAiGenerationResult {
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AiError | null>(null);

  const generate = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const service = await options.container.createGenerationService();
      const result = await service.generateFromAnalysis({
        analysis: options.analysis,
        price2x: options.price2x,
        price3x: options.price3x
      });
      setResponse(result.content);
    } catch (err) {
      setError(
        err instanceof AiError
          ? err
          : new AiProviderError(
              err instanceof Error ? err.message : 'Error inesperado',
              'unknown'
            )
      );
    } finally {
      setIsLoading(false);
    }
  }, [options]);

  const clear = useCallback(() => {
    setResponse('');
    setError(null);
  }, []);

  return { response, isLoading, error, generate, clear };
}
