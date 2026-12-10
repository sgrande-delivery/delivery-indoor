'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchCategoryRail } from '@/services/menu';
import { ProductPage } from '@/types/product-page';
import { ProductSummary } from '@/types/product';
import { HomeRail, railStatus } from './home-rail';

const CATEGORY_RAIL_STALE_TIME = 5 * 60 * 1000;

export function categoryRailQueryKey(categoryId: number) {
  return ['menu', 'category-rail', categoryId] as const;
}

export interface CategoryRail extends HomeRail<ProductSummary> {
  /** `meta.has_more` da mesma resposta; falso enquanto não há dado. */
  hasMore: boolean;
}

function selectActivatedPage(page: ProductPage): ProductPage {
  return { ...page, data: page.data.filter(product => product.activated) };
}

export function useCategoryRail(categoryId: number, enabled: boolean): CategoryRail {
  const query = useQuery({
    queryKey: categoryRailQueryKey(categoryId),
    queryFn: () => fetchCategoryRail(categoryId),
    enabled,
    staleTime: CATEGORY_RAIL_STALE_TIME,
    select: selectActivatedPage,
  });

  return {
    items: query.data?.data ?? [],
    hasMore: query.data?.meta.has_more ?? false,
    ...railStatus(query),
  };
}
