'use client';

import { useMemo } from 'react';
import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { selectVisibleCategories, useMenuCategories } from '@/hooks/use-menu-categories';
import { fetchMostOrderedProducts } from '@/services/home';
import { fetchOfferProducts } from '@/services/menu';
import { MenuCategory } from '@/types/menu-category';
import { ProductSummary } from '@/types/product';
import { HOME_OFFERS_LIMIT, HomeOffer, selectHomeOffers } from './home-offers';
import { HomeRail, toRail } from './home-rail';

export const menuOffersQueryKey = ['menu', 'offers'] as const;
export const menuMostOrderedQueryKey = ['menu', 'most-ordered'] as const;

const MENU_HOME_STALE_TIME = 5 * 60 * 1000;

export interface UseMenuHome {
  /** A que decide a tela. */
  categories: UseQueryResult<MenuCategory[]>;
  visibleCategories: MenuCategory[];
  offers: HomeRail<HomeOffer>;
  mostOrdered: HomeRail<ProductSummary>;
}

function selectActivated(products: ProductSummary[]): ProductSummary[] {
  return products.filter(product => product.activated);
}

export function useMenuHome(): UseMenuHome {
  const categories = useMenuCategories();

  const offersQuery = useQuery({
    queryKey: menuOffersQueryKey,
    queryFn: () => fetchOfferProducts(HOME_OFFERS_LIMIT),
    select: selectHomeOffers,
    staleTime: MENU_HOME_STALE_TIME,
  });

  const mostOrderedQuery = useQuery({
    queryKey: menuMostOrderedQueryKey,
    queryFn: fetchMostOrderedProducts,
    select: selectActivated,
    staleTime: MENU_HOME_STALE_TIME,
  });

  const visibleCategories = useMemo(() => selectVisibleCategories(categories.data ?? []), [categories.data]);

  return {
    categories,
    visibleCategories,
    offers: toRail(offersQuery),
    mostOrdered: toRail(mostOrderedQuery),
  };
}
