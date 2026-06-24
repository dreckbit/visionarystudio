import { Analysis } from '@/types';
import { evaluateProduct, getSuppliersArray, getSuppliersCount, ScoreResult } from '@/utils/scoring';
import { ProductScorer } from '../../domain/ports/ProductScorer';

export class ScoringProductScorer implements ProductScorer {
  evaluate(formState: Partial<Analysis>, suppliersInput: string): ScoreResult {
    return evaluateProduct(formState, suppliersInput);
  }

  getSuppliersArray(input: string): string[] {
    return getSuppliersArray(input);
  }

  getSuppliersCount(input: string): number {
    return getSuppliersCount(input);
  }
}
