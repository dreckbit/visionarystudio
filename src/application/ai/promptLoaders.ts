import { LaunchAiStage } from '@/types';

const STAGE_TO_FILE: Record<LaunchAiStage, string> = {
  naming: '/ai-prompts/naming-promise.md',
  mercado: '/ai-prompts/market-study.md',
  assets: '/ai-prompts/assets-creativos.md',
  covers: '/ai-prompts/covers-generic.md',
  landing: '/ai-prompts/landing-page.md'
};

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
