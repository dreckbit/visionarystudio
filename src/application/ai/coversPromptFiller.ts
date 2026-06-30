import { Analysis } from '@/types';

export function fillCoversPrompt(
  template: string,
  analysis: Partial<Analysis>
): string {
  return template
    .replace(/\{\{productName\}\}/g, analysis.productName || 'Producto')
    .replace(/\{\{chosenName\}\}/g, analysis.productName || 'Producto')
    .replace(
      /\{\{chosenPromise\}\}/g,
      analysis.sellingAngle || ''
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
    );
}
