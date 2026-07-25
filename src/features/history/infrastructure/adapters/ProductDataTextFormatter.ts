import { Analysis } from '@/types';
import { buildProductDataText } from '@/utils/productDataBuilder';
import { ProductDataFormatter } from '../../domain/ports/ProductDataFormatter';

export class ProductDataTextFormatter implements ProductDataFormatter {
  format(product: Analysis): string {
    return buildProductDataText(product);
  }
}
