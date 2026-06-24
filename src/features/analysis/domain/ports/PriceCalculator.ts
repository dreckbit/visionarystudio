import { CalcParams, CalcResults, Country } from '@/types';

export interface PriceCalculator {
  calculate(params: CalcParams): CalcResults;
  getDefaultConstants(country: Country): { baseFreight: number; cpa2: number };
}
