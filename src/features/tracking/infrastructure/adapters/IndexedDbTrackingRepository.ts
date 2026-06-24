import { StoreTrackingEntry, KeywordTrackingEntry } from '@/types';
import {
  getStoreTracking,
  saveStoreTracking,
  getKeywordTracking,
  saveKeywordTracking,
} from '@/db';
import { TrackingRepository } from '../../domain/ports/TrackingRepository';

export class IndexedDbTrackingRepository implements TrackingRepository {
  async getStoreTracking(): Promise<StoreTrackingEntry[]> {
    return getStoreTracking();
  }

  async saveStoreTracking(entries: StoreTrackingEntry[]): Promise<void> {
    return saveStoreTracking(entries);
  }

  async getKeywordTracking(): Promise<KeywordTrackingEntry[]> {
    return getKeywordTracking();
  }

  async saveKeywordTracking(entries: KeywordTrackingEntry[]): Promise<void> {
    return saveKeywordTracking(entries);
  }
}
