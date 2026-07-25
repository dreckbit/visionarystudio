/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analysis, Country } from '@/types';
import { formatCurrency } from './calculator';

function formatPrice(value: number | undefined | null, country: Country): string {
  if (value === undefined || value === null || Number.isNaN(Number(value)) || Number(value) === 0) {
    return 'No calculado (usar calculadora para generar)';
  }
  return formatCurrency(Number(value), country);
}

function formatText(value: string | undefined | null, fallback?: string): string {
  if (!value || value.trim() === '') {
    return fallback || '—';
  }
  return value.trim();
}

export function buildProductDataText(product: Analysis): string {
  const country = product.country || 'Colombia';

  const fields = [
    { label: 'Producto', value: formatText(product.productName) },
    { label: 'Palabras clave', value: formatText(product.keywords) },
    { label: 'Precio real fijado', value: formatPrice(product.sellPrice, country) },
    { label: 'Precio de 2 unidades', value: formatPrice(product.twoUnitOffer?.sellingPrice, country) },
    { label: 'Precio de 3 unidades', value: formatPrice(product.threeUnitOffer?.sellingPrice, country) },
    { label: 'Nivel de ticket', value: formatText(product.aov) },
    {
      label: 'Problema que resuelve',
      value: formatText(
        product.needFulfilled,
        'Por favor, defínelo según el país donde se vaya a vender.'
      ),
    },
    { label: 'Producto de referencia', value: formatText(product.devReferenceName) },
    { label: 'Descripción de la competencia', value: formatText(product.devDescription) },
    { label: 'Opiniones y reviews', value: formatText(product.devReviews) },
    {
      label: 'Tipo de oferta',
      value: formatText(
        product.offerType,
        'Por favor, genera el tipo de oferta teniendo en cuenta el tipo de público al que se le vende, país, estrato socioeconómico, sexo, edad, etc.'
      ),
    },
    { label: 'Detalle de la oferta', value: formatText(product.offerDetails) },
    {
      label: 'Ángulo de venta principal',
      value: formatText(
        product.sellingAngle,
        'Por favor, genera el ángulo de venta principal teniendo en cuenta el tipo de público al que se le vende, país, estrato socioeconómico, sexo, edad, etc.'
      ),
    },
    { label: 'Notas adicionales', value: formatText(product.notes) },
  ];

  const lines = fields.map((field) => `- **${field.label}:** ${field.value}`);

  return `# Datos del producto\n\n${lines.join('\n')}`;
}
