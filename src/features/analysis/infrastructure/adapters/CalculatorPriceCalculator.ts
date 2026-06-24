import { CalcParams, CalcResults, Country } from '@/types';
import { calcularPrecios, FREIGHT_BASE, CPA2_BY_COUNTRY } from '@/utils/calculator';
import { PriceCalculator } from '../../domain/ports/PriceCalculator';

export class CalculatorPriceCalculator implements PriceCalculator {
  calculate(params: CalcParams): CalcResults {
    return calcularPrecios(params);
  }

  getDefaultConstants(country: Country): { baseFreight: number; cpa2: number } {
    return {
      baseFreight: FREIGHT_BASE[country] ?? 0,
      cpa2: CPA2_BY_COUNTRY[country] ?? 0,
    };
  }
}
