import { Analysis } from '@/types';
import { ScoreResult } from '@/utils/scoring';

export interface ProductScorer {
  evaluate(formState: Partial<Analysis>, suppliersInput: string): ScoreResult;
  getSuppliersArray(input: string): string[];
  getSuppliersCount(input: string): number;
}
