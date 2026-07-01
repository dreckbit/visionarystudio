import { Analysis, MarketInsight, ProductLaunch } from '@/types';

export function fillCoversPrompt(
  template: string,
  analysis: Partial<Analysis>,
  marketInsight?: MarketInsight,
  launch?: ProductLaunch
): string {
  return template
    .replace(/\{\{productName\}\}/g, analysis.productName || 'Producto')
    .replace(/\{\{chosenName\}\}/g, launch?.chosenName || analysis.productName || 'Producto')
    .replace(
      /\{\{chosenPromise\}\}/g,
      launch?.chosenPromise || analysis.sellingAngle || ''
    )
    .replace(
      /\{\{productDescription\}\}/g,
      analysis.devDescription || analysis.productName || ''
    )
    .replace(/\{\{keywords\}\}/g, analysis.keywords || '')
    .replace(/\{\{needFulfilled\}\}/g, analysis.needFulfilled || '')
    .replace(/\{\{adScript\}\}/g, analysis.sellingAngle || '')
    .replace(/\{\{offerType\}\}/g, analysis.offerType || '')
    .replace(/\{\{offerDetails\}\}/g, analysis.offerDetails || '')
    .replace(/\{\{country\}\}/g, analysis.country || 'Colombia')
    .replace(
      /\{\{referenceImages\}\}/g,
      analysis.referenceImages?.length ? '[Imágenes de referencia adjuntas]' : ''
    )
    .replace(/\{\{painPoint\}\}/g, marketInsight?.painPoint || '')
    .replace(/\{\{dreamOutcome\}\}/g, marketInsight?.dreamOutcome || '')
    .replace(/\{\{buyerAvatar\}\}/g, marketInsight?.buyerAvatar || '')
    .replace(/\{\{buyerStrata\}\}/g, marketInsight?.buyerStrata || '')
    .replace(/\{\{localSlang\}\}/g, marketInsight?.localSlang || '')
    .replace(/\{\{fears\}\}/g, marketInsight?.fears || '')
    .replace(/\{\{objections\}\}/g, marketInsight?.objections || '')
    .replace(/\{\{marketAngle\}\}/g, marketInsight?.sellingAngle || '')
    .replace(/\{\{verdict\}\}/g, marketInsight?.verdict || '');
}
