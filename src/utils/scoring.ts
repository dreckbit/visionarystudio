/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analisis } from '../types';

export interface ScoreResult {
  scoreBase: number;
  scoreFinal: number;
  pricePenalty: number;
  category: string;
  resultado: string;
  extraMessage: string;
  marketMessage: string;
  breakdownItems: { label: string; points: number }[];
}

export function getProveedoresCount(proveedoresStr: string): number {
  if (!proveedoresStr || !proveedoresStr.trim()) return 0;
  return proveedoresStr.split(',').filter(p => p.trim().length > 0).length;
}

export function getProveedoresArray(proveedoresStr: string): string[] {
  if (!proveedoresStr || !proveedoresStr.trim()) return [];
  return proveedoresStr.split(',').map(p => p.trim()).filter(p => p.length > 0);
}

export function getBool(val: any): boolean {
  return val === true || val === 'Si' || val === 'Sí';
}

export function evaluateProduct(
  formState: Partial<Analisis>,
  proveedoresInputStr: string
): ScoreResult {
  const provCount = getProveedoresCount(proveedoresInputStr);
  const cCompetidores = formState.cantidadCompetidores || 'Menos de 2';
  const cTicket = formState.ticket || 'Bajo';
  const cAltaPercepcion = getBool(formState.altaPercepcionValor || 'Si');
  const cEsBlack = getBool(formState.esBlack || 'No');
  const cDisponible = getBool(formState.disponibleCatalogo || 'Si');
  const cPuedeImportar = getBool(formState.puedeImportar || 'Si');
  const cSuple = getBool(formState.supleNecesidad || 'Si');
  const cEfectoWOW = getBool(formState.efectoWOW || 'Si');
  const cAnuncio = getBool(formState.anuncioCautivador || 'No');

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
  const cPrecioCompetencia = Number(formState.precioCompetencia) || 0;
  const cPrecioVenta = Number(formState.precioVentaReal) || 0;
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
  let resultado = '';
  if (scoreBase >= 8) {
    resultado = cCompetidores === 'Menos de 2'
      ? `Testeo fijo, Puntuación: ${scoreFinal}`
      : `Puntuación: ${scoreFinal}`;
  } else {
    resultado = `${category}, Puntuación: ${scoreFinal}`;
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
    resultado,
    extraMessage,
    marketMessage,
    breakdownItems,
  };
}
