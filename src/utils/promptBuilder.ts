/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analysis } from '../types';
import { fillCoversPrompt } from '@/application/ai/coversPromptFiller';

function formatCOP(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return 'No indicado';
  }
  return `${Number(value).toLocaleString('es-CO')} COP`;
}

function formatPct(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return 'No indicado';
  }
  return `${Number(value).toFixed(1)}%`;
}

function formatText(value: string | undefined | null): string {
  if (!value || value.trim() === '') return 'No indicado';
  return value.trim();
}

export async function buildMasterPrompt(
  productData: Partial<Analysis>,
  bundlePrices?: { price2x?: number; price3x?: number }
): Promise<string> {
  const response = await fetch('/ia_prompt/SISTEMA_MAESTRO_MARKETING_ECOM.md');

  if (!response.ok) {
    throw new Error(
      `No se pudo cargar el prompt maestro (${response.status}: ${response.statusText}).`
    );
  }

  const masterPrompt = await response.text();

  const coversResponse = await fetch('/ai-prompts/covers-generic.md');
  if (!coversResponse.ok) {
    throw new Error(
      `No se pudo cargar el prompt de covers (${coversResponse.status}: ${coversResponse.statusText}).`
    );
  }
  const coversTemplate = await coversResponse.text();
  const coversPrompt = fillCoversPrompt(coversTemplate, productData);

  const sellPrice = formatCOP(productData.sellPrice);
  const ticket = productData.aov || 'No indicado';

  function isValidBundlePrice(value: number | undefined | null): value is number {
    return value !== undefined && value !== null && !Number.isNaN(value) && value > 0;
  }

  const isBundle = /bundle/i.test(productData.offerType || '');
  const bundleParts: string[] = [];
  if (bundlePrices && isValidBundlePrice(bundlePrices.price2x)) {
    bundleParts.push(`2 unidades por ${formatCOP(bundlePrices.price2x)}`);
  }
  if (bundlePrices && isValidBundlePrice(bundlePrices.price3x)) {
    bundleParts.push(`3 unidades por ${formatCOP(bundlePrices.price3x)}`);
  }
  const bundleLine =
    isBundle && bundleParts.length > 0
      ? `- **Precios de bundle calculados:** ${bundleParts.join(' / ')}\n`
      : '';

  const briefSection = `
# BRIEF DEL PRODUCTO

- **Nombre tentativo:** ${formatText(productData.productName)}
- **Producto / Link de referencia:** ${formatText(productData.devReferenceName)}
- **Descripción base y características:** ${formatText(productData.devDescription)}
- **Opiniones y reviews clave:** ${formatText(productData.devReviews)}
- **Tipo de Oferta:** ${formatText(productData.offerType)}
- **Detalles de la Oferta:** ${formatText(productData.offerDetails)}
`;

  const contextSection = `
# CONTEXTO COMERCIAL

- **Precio de venta:** ${sellPrice}
- **Nivel de ticket:** ${ticket}
- **Tipo de Oferta:** ${formatText(productData.offerType)}
- **Detalles de la Oferta:** ${formatText(productData.offerDetails)}
${bundleLine}- **Ángulo principal de venta:** ${formatText(productData.sellingAngle)}
- **Tienda destino:** ${formatText(productData.store)}
- **Colección:** ${formatText(productData.collection)}
- **Veredicto del análisis:** ${formatText(productData.result)} (Score: ${productData.score ?? 'No indicado'})
`;

  const executionSection = `
# EJECUCIÓN SOLICITADA

- Ignorá la instrucción final del archivo que pide los nombres y descripciones de marketplaces. Esa información ya está incluida en el # BRIEF DEL PRODUCTO.
- Ejecutá la FASE 1: INVESTIGACIÓN "EL DETECTIVE" usando el brief y el contexto comercial proporcionados.
- Esperá mi "GO" antes de pasar a la FASE 2.
`;

  const coversSection = `
---

# PROMPT PARA GENERAR COVERS/MINIATURAS

${coversPrompt.trim()}
`;

  return `${masterPrompt.trim()}${briefSection}${contextSection}${executionSection}${coversSection}`;
}
