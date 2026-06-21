/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CalcParams, CalcResults, Country } from '../types';

export const FREIGHT_BASE: Record<Country, number> = {
  Colombia: 15500,
  Mexico: 180,
  Ecuador: 7,
  España: 5,
  Chile: 6500,
  Peru: 15,
};

export const CPA2_BY_COUNTRY: Record<Country, number> = {
  Colombia: 18000,
  Mexico: 90,
  Ecuador: 4,
  España: 7,
  Chile: 4400,
  Peru: 17,
};

export function calcularPrecios(params: CalcParams): CalcResults {
  const {
    country,
    supplierPrice = 0,
    baseFreight,
    costAdm = 0,
    fulfillmentCost = 0,
    profitPct = 15,
    effectivenessPct = 75,
    pctCPA = 20,
    cancellationPct = 10,
    taxPct = 0,
    cpa2,
  } = params;

  const flete = baseFreight !== null ? baseFreight : (FREIGHT_BASE[country] || 0);
  const cpa2Val = cpa2 !== null ? cpa2 : (CPA2_BY_COUNTRY[country] || 0);

  const ef = effectivenessPct / 100;   
  const cp = pctCPA / 100;           
  const ca = cancellationPct / 100;    
  const im = taxPct / 100;     
  const ut = profitPct / 100;      

  // Flete con devoluciones = Flete base / Efectividad
  const returnFreight = ef > 0 ? flete / ef : 0;

  // CPA Parametrizado = ((PrecioProv + FleteDev + CostAdm + Fullfilment) / 0.6) * CPA%
  const cpaParam = ((supplierPrice + returnFreight + costAdm + fulfillmentCost) / 0.6) * cp;

  // CPA Costeado = MAX(CPA Param, CPA2) / (Efectividad - Cancelados)
  const divisor = ef - ca;
  const cpaCosted = divisor > 0 ? Math.max(cpaParam, cpa2Val) / divisor : 0;

  // Impuestos
  const divisorImp = 1 - cp;
  const taxes = divisorImp > 0 ? Math.max(0, ((supplierPrice + returnFreight + costAdm + fulfillmentCost + cpaCosted) / divisorImp - ut - im) * im) : 0;

  // Costos totales
  const totalCosts = supplierPrice + returnFreight + costAdm + fulfillmentCost + cpaCosted;

  // Utilidad = Costos totales * %Utilidad
  const profit = totalCosts * ut;

  // Precio Venta Sugerido = Costos totales + Utilidad
  const suggestedPrice = Math.round(totalCosts + profit);

  // Suggested values based on real sales value (coincides with suggested price by default)
  const actualSellPrice = params.supplierPrice ? suggestedPrice : 0; 
  const actualProfit = actualSellPrice - totalCosts;
  const actualProfitPct = totalCosts > 0 ? (actualProfit / totalCosts) : 0;

  // CPA Breakeven = UtilidadReal + MAX(CPA Param, CPA2)
  const breakEvenCpa = Math.round(actualProfit + Math.max(cpaParam, cpa2Val));

  // Multi-unit bundle discount offers
  const twoUnitOffer = {
    sellingPrice: Math.round((suggestedPrice * 2) - ((suggestedPrice * 2) * 0.20) + (flete * 0.20)),
    profit: 0,
  };
  twoUnitOffer.profit = Math.round(twoUnitOffer.sellingPrice - cpaCosted - supplierPrice);

  const threeUnitOffer = {
    sellingPrice: Math.round((suggestedPrice * 3) - ((suggestedPrice * 3) * 0.30) + (flete * 0.20)),
    profit: 0,
  };
  threeUnitOffer.profit = Math.round(threeUnitOffer.sellingPrice - cpaCosted - (supplierPrice * 2));

  return {
    baseFreight: flete,
    returnFreight: Math.round(returnFreight),
    cpaParam: Math.round(cpaParam),
    cpa2: Math.round(cpa2Val),
    cpaCosted: Math.round(cpaCosted),
    taxes: Math.round(taxes),
    totalCosts: Math.round(totalCosts),
    profit: Math.round(profit),
    suggestedPrice,
    actualProfit: Math.round(actualProfit),
    actualProfitPct,
    breakEvenCpa,
    twoUnitOffer,
    threeUnitOffer,
  };
}

const CURRENCY_CONFIG: Record<string, { symbol: string; locale: string }> = {
  Colombia:  { symbol: '$',  locale: 'es-CO' },
  Mexico:    { symbol: '$',  locale: 'es-MX' },
  Ecuador:   { symbol: '$',  locale: 'es-EC' },
  Chile:     { symbol: '$',  locale: 'es-CL' },
  Peru:      { symbol: 'S/', locale: 'es-PE' },
  España:    { symbol: '€',  locale: 'es-ES' },
};

export function formatCurrency(n: number, country: Country): string {
  const cfg = CURRENCY_CONFIG[country] || { symbol: '$', locale: 'es-ES' };
  return cfg.symbol + ' ' + n.toLocaleString(cfg.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}
