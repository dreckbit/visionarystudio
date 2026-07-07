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

/** File name of the dedicated cover prompt generator (skill 06A). */
export const COVER_PROMPT_FILE = '/ai-prompts/skill-06-covers-prompt.md';

/** File name of the landing copy generator (skill 06B step 1). */
export const LANDING_COPY_PROMPT_FILE = '/ai-prompts/skill-06-landing-copy.md';

/** File name of the landing image prompt generator (skill 06B step 2). */
export const LANDING_VISUAL_PROMPT_FILE = '/ai-prompts/skill-06-landing-prompt.md';

/** File name of the ADN Visual prompt (not a LaunchAiStage, so it has its own loader). */
export const VISUAL_IDENTITY_PROMPT_FILE = '/ai-prompts/skill-03-adn-visual.md';

/**
 * Load the dedicated cover prompt generator. This prompt produces a single
 * English image-generation prompt for one cover angle without invoking an image
 * provider.
 */
export async function loadCoverPrompt(): Promise<string> {
  const response = await fetch(COVER_PROMPT_FILE);
  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt de cover (${response.status}: ${response.statusText})`
    );
  }
  return response.text();
}

/**
 * Load the landing copy generator. This prompt produces structured JSON copy
 * for a single landing section.
 */
export async function loadLandingCopyPrompt(): Promise<string> {
  const response = await fetch(LANDING_COPY_PROMPT_FILE);
  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt de copy de landing (${response.status}: ${response.statusText})`
    );
  }
  return response.text();
}

/**
 * Load the landing visual prompt generator. This prompt takes the JSON copy
 * produced by `loadLandingCopyPrompt` and outputs an English image-generation
 * prompt for the landing section.
 */
export async function loadLandingVisualPrompt(): Promise<string> {
  const response = await fetch(LANDING_VISUAL_PROMPT_FILE);
  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt visual de landing (${response.status}: ${response.statusText})`
    );
  }
  return response.text();
}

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
