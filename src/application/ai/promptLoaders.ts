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

/** File name of the ADN Visual prompt (not a LaunchAiStage, so it has its own loader). */
export const VISUAL_IDENTITY_PROMPT_FILE = '/ai-prompts/skill-03-adn-visual.md';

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

/**
 * Load the ADN Visual prompt. This prompt is not a `LaunchAiStage`, so it uses
 * its own dedicated file and loader.
 */
export async function loadVisualIdentityPrompt(): Promise<string> {
  const response = await fetch(VISUAL_IDENTITY_PROMPT_FILE);
  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt de ADN Visual (${response.status}: ${response.statusText})`
    );
  }
  return response.text();
}
