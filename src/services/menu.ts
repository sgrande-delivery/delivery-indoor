import { CATEGORY_DEFAULT_SORT } from '@/components/category/category-sort';
import { CategoryFilters, categoryFiltersToSearch } from '@/helpers/category-params';
import { MenuCategory } from '@/types/menu-category';
import { ProductPage, ProductPageResponse } from '@/types/product-page';
import { api } from './api';
import { boardCatalogParams } from './catalog-environment';
import { searchPageParams } from './search';

// A trilha é vitrine: dez cards sustentam a rolagem horizontal sem virar catálogo. O resto está a um "Ver todos".
export const CATEGORY_RAIL_LIMIT = 10;

export async function fetchCategories(): Promise<MenuCategory[]> {
  const response = await api.get<{ data: MenuCategory[] }>('/categories/v2', { params: boardCatalogParams({}) });

  return response.data.data;
}

/** `only_offers` vai como `1` (`true` é 422), e a ordenação por desconto é do servidor. */
export async function fetchOfferProducts(limit: number): Promise<ProductPage> {
  const response = await api.get<ProductPageResponse>('/products/v2', {
    params: boardCatalogParams({ only_offers: 1, sort: 'discount_desc', limit }),
  });

  return selectProductPage(response.data);
}

/**
 * O recorte da resposta para o formato de `ProductPage`: a resposta traz `meta.facets` e o tipo não,
 * e sem este passo as facetas ficariam no cache do React Query ao lado de páginas sem elas.
 */
export function selectProductPage(payload: ProductPageResponse): ProductPage {
  const { total, per_page, current_page, last_page, has_more } = payload.meta;

  return { data: payload.data, meta: { total, per_page, current_page, last_page, has_more } };
}

/** A ordem padrão é `best_selling` (RN-10 da #151): a trilha da home segue a mesma. */
export async function fetchCategoryPage(
  categoryId: number,
  filters: CategoryFilters,
  page: number
): Promise<ProductPage> {
  const response = await api.get<ProductPageResponse>('/products/v2', {
    params: searchPageParams(categoryFiltersToSearch(categoryId, filters), page),
  });

  return selectProductPage(response.data);
}

/** A página 1 da categoria sem filtro, em `best_selling` como `fetchCategoryPage`: a trilha é o começo do "Ver todos". */
export async function fetchCategoryRail(categoryId: number): Promise<ProductPage> {
  const response = await api.get<ProductPageResponse>('/products/v2', {
    params: boardCatalogParams({ category_id: categoryId, sort: CATEGORY_DEFAULT_SORT, limit: CATEGORY_RAIL_LIMIT }),
  });

  return selectProductPage(response.data);
}
