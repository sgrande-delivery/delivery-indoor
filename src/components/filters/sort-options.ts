import { ProductSort } from '@/types/product-page';

export interface SortOption {
  sort: ProductSort;
  label: string;
}

/** Um `sort` que a tela não lista vale como o padrão dela: `null`, que a leitura e o pedido resolvem para o padrão. */
export function normalizeSort<T extends { sort: ProductSort | null }>(filters: T, options: readonly SortOption[]): T {
  if (filters.sort === null || options.some(option => option.sort === filters.sort)) {
    return filters;
  }

  return { ...filters, sort: null };
}
