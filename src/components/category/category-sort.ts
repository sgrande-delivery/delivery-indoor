import { ProductSort } from '@/types/product-page';

export interface CategorySortOption {
  sort: ProductSort;
  label: string;
}

/** As ordenações que a categoria oferece, na ordem do desenho. */
export const categorySortOptions: readonly CategorySortOption[] = [
  { sort: 'best_selling', label: 'Mais vendidos' },
  { sort: 'rating', label: 'Melhor avaliados' },
  { sort: 'price_asc', label: 'Menor preço' },
  { sort: 'price_desc', label: 'Maior preço' },
];

export const CATEGORY_DEFAULT_SORT: ProductSort = 'best_selling';
