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
    precioProveedor = 0,
    fleteBase,
    costAdm = 0,
    fullfilment = 0,
    pctUtilidad = 15,
    pctEfectividad = 75,
    pctCPA = 20,
    pctCancelados = 10,
    pctImpuestos = 0,
    cpa2,
  } = params;

  const flete = fleteBase !== null ? fleteBase : (FREIGHT_BASE[country] || 0);
  const cpa2Val = cpa2 !== null ? cpa2 : (CPA2_BY_COUNTRY[country] || 0);

  const ef = pctEfectividad / 100;   
  const cp = pctCPA / 100;           
  const ca = pctCancelados / 100;    
  const im = pctImpuestos / 100;     
  const ut = pctUtilidad / 100;      

  // Flete con devoluciones = Flete base / Efectividad
  const fleteDev = ef > 0 ? flete / ef : 0;

  // CPA Parametrizado = ((PrecioProv + FleteDev + CostAdm + Fullfilment) / 0.6) * CPA%
  const cpaParam = ((precioProveedor + fleteDev + costAdm + fullfilment) / 0.6) * cp;

  // CPA Costeado = MAX(CPA Param, CPA2) / (Efectividad - Cancelados)
  const divisor = ef - ca;
  const cpaCosteado = divisor > 0 ? Math.max(cpaParam, cpa2Val) / divisor : 0;

  // Impuestos
  const divisorImp = 1 - cp;
  const impuestos = divisorImp > 0 ? Math.max(0, ((precioProveedor + fleteDev + costAdm + fullfilment + cpaCosteado) / divisorImp - ut - im) * im) : 0;

  // Costos totales
  const costosTotales = precioProveedor + fleteDev + costAdm + fullfilment + cpaCosteado;

  // Utilidad = Costos totales * %Utilidad
  const utilidad = costosTotales * ut;

  // Precio Venta Sugerido = Costos totales + Utilidad
  const precioSugerido = Math.round(costosTotales + utilidad);

  // Suggested values based on real sales value (coincides with suggested price by default)
  const precioVentaReal = params.precioProveedor ? precioSugerido : 0; 
  const utilidadReal = precioVentaReal - costosTotales;
  const pctUtilidadReal = costosTotales > 0 ? (utilidadReal / costosTotales) : 0;

  // CPA Breakeven = UtilidadReal + MAX(CPA Param, CPA2)
  const cpaBreakeven = Math.round(utilidadReal + Math.max(cpaParam, cpa2Val));

  // Multi-unit bundle discount offers
  const oferta2U = {
    valorVenta: Math.round((precioSugerido * 2) - ((precioSugerido * 2) * 0.20) + (flete * 0.20)),
    utilidad: 0,
  };
  oferta2U.utilidad = Math.round(oferta2U.valorVenta - cpaCosteado - precioProveedor);

  const oferta3U = {
    valorVenta: Math.round((precioSugerido * 3) - ((precioSugerido * 3) * 0.30) + (flete * 0.20)),
    utilidad: 0,
  };
  oferta3U.utilidad = Math.round(oferta3U.valorVenta - cpaCosteado - (precioProveedor * 2));

  return {
    fleteBase: flete,
    fleteDev: Math.round(fleteDev),
    cpaParam: Math.round(cpaParam),
    cpa2: Math.round(cpa2Val),
    cpaCosteado: Math.round(cpaCosteado),
    impuestos: Math.round(impuestos),
    costosTotales: Math.round(costosTotales),
    utilidad: Math.round(utilidad),
    precioSugerido,
    utilidadReal: Math.round(utilidadReal),
    pctUtilidadReal,
    cpaBreakeven,
    oferta2U,
    oferta3U,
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
