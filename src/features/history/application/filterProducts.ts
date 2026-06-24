import { Analysis } from '@/types';

export interface FilterProductsOptions {
  searchTerm: string;
  collection: string;
  verdict: string;
}

export function filterProducts(
  products: Analysis[],
  options: FilterProductsOptions
): Analysis[] {
  const search = options.searchTerm.toLowerCase();

  return products
    .filter((product) => {
      const matchSearch = product.productName.toLowerCase().includes(search);
      const matchCollection = options.collection
        ? product.collection === options.collection
        : true;
      const matchVerdict = options.verdict
        ? product.category === options.verdict
        : true;
      return matchSearch && matchCollection && matchVerdict;
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return dateB - dateA;
    });
}
