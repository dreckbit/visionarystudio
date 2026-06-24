import { StoreTrackingEntry, KeywordTrackingEntry } from '@/types';

export interface TrackingRepository {
  getStoreTracking(): Promise<StoreTrackingEntry[]>;
  saveStoreTracking(entries: StoreTrackingEntry[]): Promise<void>;
  getKeywordTracking(): Promise<KeywordTrackingEntry[]>;
  saveKeywordTracking(entries: KeywordTrackingEntry[]): Promise<void>;
}
