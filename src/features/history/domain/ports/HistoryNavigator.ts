import { Analysis } from '@/types';

export interface HistoryNavigator {
  edit(id: number): void;
  launch(product: Analysis): void;
}
