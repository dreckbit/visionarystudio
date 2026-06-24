import { Analysis } from '@/types';
import { AnalysisValidationError } from '../../domain/errors/AnalysisValidationError';
import { SuppliersParser } from './SuppliersParser';

export class AnalysisFormValidator {
  static validate(formState: Partial<Analysis>, suppliersInput: string): void {
    if (!formState.productName || !formState.productName.trim()) {
      throw new AnalysisValidationError('El nombre del producto es obligatorio');
    }

    const firstMissing = [
      { valid: SuppliersParser.parseCount(suppliersInput) > 0, label: 'Proveedores' },
      { valid: !!formState.productLink?.trim(), label: 'Enlace del Producto' },
      { valid: !!formState.keywords?.trim(), label: 'Palabras Clave' },
      { valid: Number(formState.supplierPrice) > 0, label: 'Precio Proveedor' },
      { valid: Number(formState.sellPrice) > 0, label: 'Precio de Venta Real' },
      { valid: !!formState.needFulfilled?.trim(), label: '¿Qué necesidad suple?' },
      { valid: !!formState.videoLink?.trim(), label: 'Enlace del Anuncio' },
      { valid: !!formState.developer?.trim(), label: 'Quién lo desarrolla' },
      { valid: !!formState.sellingAngle?.trim(), label: 'Ángulo de Venta Principal' },
      { valid: !!formState.campaignName?.trim(), label: 'Nombre de la Campaña' },
    ].find(f => !f.valid);

    if (firstMissing) {
      throw new AnalysisValidationError(`Completá: ${firstMissing.label}`);
    }
  }
}
