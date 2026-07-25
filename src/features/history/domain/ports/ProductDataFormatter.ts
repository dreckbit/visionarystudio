import { Analysis } from '@/types';

export interface ProductDataFormatter {
  format(product: Analysis): string;
}
