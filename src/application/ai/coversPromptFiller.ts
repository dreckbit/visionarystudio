import { Analysis } from '@/types';

export function fillCoversPrompt(
  template: string,
  analysis: Partial<Analysis>
): string {
  return template
    .replace(/\{\{productName\}\}/g, analysis.productName || 'Producto')
    .replace(
      /\{\{productDescription\}\}/g,
      analysis.devDescription || analysis.productName || ''
    )
    .replace(/\{\{adScript\}\}/g, analysis.sellingAngle || '')
    .replace(
      /\{\{referenceImages\}\}/g,
      analysis.referenceImages?.length ? '[Imágenes de referencia adjuntas]' : ''
    )
    .replace(/\{\{offerType\}\}/g, analysis.offerType || '')
    .replace(/\{\{offerDetails\}\}/g, analysis.offerDetails || '');
}
