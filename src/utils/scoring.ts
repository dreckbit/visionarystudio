/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analysis } from '../types';

export interface ScoreResult {
  scoreBase: number;
  scoreFinal: number;
  pricePenalty: number;
  category: string;
  result: string;
  extraMessage: string;
  marketMessage: string;
  breakdownItems: { label: string; points: number }[];
}

export function getSuppliersCount(suppliersStr: string): number {
  if (!suppliersStr || !suppliersStr.trim()) return 0;
  return suppliersStr.split(',').filter(p => p.trim().length > 0).length;
}

export function getSuppliersArray(suppliersStr: string): string[] {
  if (!suppliersStr || !suppliersStr.trim()) return [];
  return suppliersStr.split(',').map(p => p.trim()).filter(p => p.length > 0);
}

export function getBool(val: any): boolean {
  return val === true || val === 'Si' || val === 'Sí';
}

export function evaluateProduct(
  formState: Partial<Analysis>,
  suppliersInputStr: string
): ScoreResult {
  const provCount = getSuppliersCount(suppliersInputStr);
  const cCompetidores = formState.competitorCount || 'Menos de 2';
  const cTicket = formState.aov || 'Bajo';
  const cAltaPercepcion = getBool(formState.highValuePerception || 'Si');
  const cEsBlack = getBool(formState.isBlackProduct || 'No');
  const cDisponible = getBool(formState.catalogAvailable || 'Si');
  const cPuedeImportar = getBool(formState.canImport || 'Si');
  const cSuple = getBool(formState.satisfiesNeed || 'Si');
  const cEfectoWOW = getBool(formState.wowEffect || 'Si');
  const cAnuncio = getBool(formState.captivatingAd || 'No');

  // 1. Base Score calculation
  let scoreBase = 0;
  scoreBase += provCount < 5 ? 1 : 0;
  scoreBase += cEsBlack ? -1 : 1;
  scoreBase += cAltaPercepcion ? 1 : -1;
  
  if (cCompetidores === 'Menos de 2') scoreBase += 1;
  else if (cCompetidores === 'Mas de 3') scoreBase -= 1;

  if (cTicket === 'Bajo') scoreBase += 2;
  else if (cTicket === 'Medio') scoreBase += 1;
  else if (cTicket === 'Alto') scoreBase -= 1;

  const siFields = [cDisponible, cPuedeImportar, cSuple, cEfectoWOW, cAnuncio, cAltaPercepcion, cEsBlack];
  scoreBase += siFields.filter(Boolean).length;

  // 2. Pricing penalty
  const cPrecioCompetencia = Number(formState.competitorPrice) || 0;
  const cPrecioVenta = Number(formState.sellPrice) || 0;
  const pricePenalty = (cPrecioCompetencia > 0 && cPrecioCompetencia < cPrecioVenta) ? -1 : 1;
  
  const scoreFinal = scoreBase + pricePenalty;

  // 3. Category classification
  let category = '';
  if (scoreBase >= 8) {
    category = 'Testeo fijo';
  } else {
    // Score Alt evaluation
    let scoreAlt = 0;
    scoreAlt += provCount < 5 ? 1 : 0;
    
    if (cCompetidores === 'Menos de 2') scoreAlt += 1;
    else if (cCompetidores === 'Mas de 3') scoreAlt -= 1;
    
    scoreAlt += cAltaPercepcion ? 1 : -1;
    scoreAlt += cEsBlack ? -1 : 1;

    if (cTicket === 'Bajo') scoreAlt += 2;
    else if (cTicket === 'Medio') scoreAlt += 1;
    else if (cTicket === 'Alto') scoreAlt -= 1;

    const siFieldsAlt = [cPuedeImportar, cSuple, cEfectoWOW, cAnuncio];
    scoreAlt += siFieldsAlt.filter(Boolean).length;
    scoreAlt += (cPrecioCompetencia > 0 && cPrecioCompetencia < cPrecioVenta) ? -1 : 1;

    category = scoreAlt > 5 ? 'Alta posibilidad de testeo' : 'No se debería testear';
  }

  // 4. Clean human verdict labels
  let result = '';
  if (scoreBase >= 8) {
    result = cCompetidores === 'Menos de 2'
      ? `Testeo fijo, Puntuación: ${scoreFinal}`
      : `Puntuación: ${scoreFinal}`;
  } else {
    result = `${category}, Puntuación: ${scoreFinal}`;
  }

  // 5. Secondary system tips
  let extraMessage = '';
  if (cCompetidores === 'Entre 2 y 3' && scoreFinal > 5) {
    extraMessage = 'Este producto solo se debería testear si se tiene mejor precio que la competencia';
  }

  const marketMessage = cDisponible
    ? 'El producto está en Market Place, se debe hacer un buen análisis de la competencia, de ángulos de venta, que tan quemado pueda estar el producto en el mercado o no'
    : 'Se puede considerar desarrollar o importar el producto, ya que no está en el market place del país';

  // 6. Build modular score breakdown items
  const breakdownItems = [
    { label: `Proveedores (${provCount < 5 ? '< 5' : '≥ 5'})`, points: provCount < 5 ? 1 : 0 },
    { label: `Competidores (${cCompetidores})`, points: cCompetidores === 'Menos de 2' ? 1 : cCompetidores === 'Mas de 3' ? -1 : 0 },
    { label: `Ticket de compra (${cTicket})`, points: cTicket === 'Bajo' ? 2 : cTicket === 'Medio' ? 1 : -1 },
    { label: `Alta Percepción (${cAltaPercepcion ? 'Sí' : 'No'})`, points: cAltaPercepcion ? 1 : -1 },
    { label: `Es de nicho Black (${cEsBlack ? 'Sí' : 'No'})`, points: cEsBlack ? -1 : 1 },
    { label: `Respuestas "Sí"`, points: siFields.filter(Boolean).length },
    { label: 'Penalización Competencia', points: pricePenalty },
  ];

  return {
    scoreBase,
    scoreFinal,
    pricePenalty,
    category,
    result,
    extraMessage,
    marketMessage,
    breakdownItems,
  };
}
