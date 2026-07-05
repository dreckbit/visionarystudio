import { LaunchAiStage } from '@/types';

const STAGE_TO_FILE: Record<LaunchAiStage, string> = {
  naming: '/ai-prompts/naming-promise.md',
  mercado: '/ai-prompts/market-study.md',
  assets: '/ai-prompts/assets-creativos.md',
  copy: '/ai-prompts/ad-copy.md',
  covers: '/ai-prompts/covers-generic.md',
  landing: '/ai-prompts/landing-page.md'
};

/** File name of the unified studio prompt (single-pass: naming+mercado+assets+covers+landing). */
export const STUDIO_PROMPT_FILE = '/ai-prompts/studio-completo.md';

export async function loadPrompt(stage: LaunchAiStage): Promise<string> {
  const file = STAGE_TO_FILE[stage];
  if (!file) {
    throw new Error(`Etapa no soportada: ${stage}`);
  }

  const response = await fetch(file);
  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt de ${stage} (${response.status}: ${response.statusText})`
    );
  }

  return response.text();
}

/**
 * Load the unified studio prompt that returns the full `UnifiedStudio` JSON
 * in a single call. Used when the `USE_UNIFIED_STUDIO` feature flag is on.
 */
export async function loadStudioPrompt(): Promise<string> {
  const response = await fetch(STUDIO_PROMPT_FILE);
  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt maestro del estudio (${response.status}: ${response.statusText})`
    );
  }
  return response.text();
}
