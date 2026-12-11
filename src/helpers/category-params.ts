import { CATEGORY_DEFAULT_SORT, categorySortOptions } from '@/components/category/category-sort';
import { normalizeSort } from '@/components/filters/sort-options';
import { CATEGORY_SEARCH_PARAM, categoryRouteHref } from '@/routes/app-routes';
import { ProductSort } from '@/types/product-page';
import {
  emptySearchFilters,
  parseSearchFilters,
  preserveSearchParams,
  SearchFilters,
  searchParamNames,
  SearchParamSource,
} from './search-params';

/** O que a categoria edita: ordenação e ingredientes. Termo, categoria e promoções não existem aqui (RN-02). */
export interface CategoryFilters {
  sort: ProductSort | null;
  includeIngredients: string[];
  excludeIngredients: string[];
}

export const emptyCategoryFilters: CategoryFilters = { sort: null, includeIngredients: [], excludeIngredients: [] };

/** `sort` fora das quatro opções da categoria vale como ausente (RN-07). */
export function parseCategoryFilters(source: SearchParamSource): CategoryFilters {
  const { sort, includeIngredients, excludeIngredients } = normalizeSort(
    parseSearchFilters(source),
    categorySortOptions
  );

  return {
    sort,
    includeIngredients,
    excludeIngredients,
  };
}

export function resolveCategorySort(filters: CategoryFilters): ProductSort {
  return filters.sort ?? CATEGORY_DEFAULT_SORT;
}

/** O recorte como `SearchFilters`, para o pedido: `categoryId` entra à parte, e termo e promoções ficam de fora. */
export function categoryFiltersToSearch(categoryId: number, filters: CategoryFilters): SearchFilters {
  return {
    ...emptySearchFilters,
    categoryId,
    sort: resolveCategorySort(filters),
    includeIngredients: filters.includeIngredients,
    excludeIngredients: filters.excludeIngredients,
  };
}

export function hasCategoryFilters(filters: CategoryFilters): boolean {
  return (
    resolveCategorySort(filters) !== CATEGORY_DEFAULT_SORT ||
    filters.includeIngredients.length > 0 ||
    filters.excludeIngredients.length > 0
  );
}

/** Nunca escreve `category_id`, `q` nem `only_offers`; o padrão de `sort` não vai para o endereço. */
export function buildCategoryHref(categoryId: number, filters: CategoryFilters): string {
  const [pathname] = categoryRouteHref(categoryId).split('?');
  const params = new URLSearchParams({ [CATEGORY_SEARCH_PARAM]: String(categoryId) });

  if (filters.sort !== null && filters.sort !== CATEGORY_DEFAULT_SORT) {
    params.set(searchParamNames.sort, filters.sort);
  }

  for (const id of filters.includeIngredients) {
    params.append(`${searchParamNames.includeIngredients}[]`, id);
  }

  for (const id of filters.excludeIngredients) {
    params.append(`${searchParamNames.excludeIngredients}[]`, id);
  }

  return `${pathname}?${params.toString()}`;
}

/**
 * Como `withSearchHref`, mas `category` é do recorte: o `preserveSearchParams` não o conhece e o duplicaria.
 * Sobra do endereço atual só o que é de fora (o `product` da folha).
 */
export function withCategoryHref(currentSearch: string, categoryId: number, filters: CategoryFilters): string {
  const outside = new URLSearchParams(currentSearch);
  outside.delete(CATEGORY_SEARCH_PARAM);

  return preserveSearchParams(outside.toString(), buildCategoryHref(categoryId, filters));
}
