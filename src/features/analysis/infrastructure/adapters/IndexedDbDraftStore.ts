import { saveConfig, getConfig, deleteConfig } from '@/db';
import { AnalysisDraft, AnalysisDraftStore } from '../../domain/ports/AnalysisDraftStore';

const KEY_PREFIX = 'draft:';

function isValidDraft(value: unknown): value is AnalysisDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Record<string, unknown>;
  return (
    draft.formState !== null &&
    typeof draft.formState === 'object' &&
    !Array.isArray(draft.formState) &&
    typeof draft.suppliersInput === 'string'
  );
}

export class IndexedDbDraftStore implements AnalysisDraftStore {
  async load(key: string): Promise<AnalysisDraft | null> {
    if (typeof indexedDB === 'undefined') return null;
    try {
      const stored = await getConfig(KEY_PREFIX + key);
      if (!stored || !Array.isArray(stored) || typeof stored[0] !== 'string') return null;
      const parsed: unknown = JSON.parse(stored[0]);
      return isValidDraft(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  async save(key: string, draft: AnalysisDraft): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    await saveConfig(KEY_PREFIX + key, [JSON.stringify(draft)]);
  }

  async clear(key: string): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    await deleteConfig(KEY_PREFIX + key);
  }
}
