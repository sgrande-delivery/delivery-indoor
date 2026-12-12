'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { styled } from '@mui/material/styles';
import InlineError from '@/components/error/InlineError';
import RouteErrorState from '@/components/error/RouteErrorState';
import FiltersControl from '@/components/filters/FiltersControl';
import MenuCategoryRail from '@/components/menu/MenuCategoryRail';
import MenuScreenLayout from '@/components/menu/MenuScreenLayout';
import MenuSearchChip from '@/components/menu/MenuSearchChip';
import PhoneOnly from '@/components/menu/PhoneOnly';
import ProductGridSkeleton from '@/components/menu/ProductGridSkeleton';
import { useMenuScreenScroller } from '@/components/menu/menu-scroller';
import { tabletShellMediaQuery } from '@/components/shell/shell-metrics';
import { productGridMetrics } from '@/components/menu/product-grid-metrics';
import { tabletGutter } from '@/components/menu/tablet-gutter';
import { MENU_ERROR_DESCRIPTION, MENU_ERROR_TITLE, MENU_REFRESH_ERROR } from '@/components/menu/menu-copy';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import {
  buildCategoryHref,
  categoryFiltersToSearch,
  emptyCategoryFilters,
  hasCategoryFilters,
  parseCategoryFilters,
  resolveCategorySort,
  withCategoryHref,
} from '@/helpers/category-params';
import { SearchFilters, searchParamsToSource } from '@/helpers/search-params';
import { resolveScrollBehavior } from '@/helpers/scroll-behavior';
import { useLoadMore } from '@/hooks/use-load-more';
import { selectVisibleCategories, useMenuCategories } from '@/hooks/use-menu-categories';
import { useQueryScreenState } from '@/hooks/use-query-screen-state';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import { categoryRouteHref } from '@/routes/app-routes';
import { ProductSummary } from '@/types/product';
import { categoryRailMetrics, controlSizes, fontFamilies, pxToRem, searchSectionMetrics, spacingScale } from '@/theme';
import CategoryListSkeleton from './CategoryListSkeleton';
import CategoryProductList from './CategoryProductList';
import CategoryProductItem from './CategoryProductItem';
import { categoryFiltersSurface } from './category-filters-surface';
import { CATEGORY_DEFAULT_SORT } from './category-sort';
import { useCategoryProducts } from './use-category-products';

const EMPTY_TITLE = 'Nenhum produto para mostrar';
const EMPTY_FILTERED_TITLE = 'Nenhum produto com esses filtros';
const EMPTY_FILTERED_DESCRIPTION = 'Tire um dos filtros ou escolha outra categoria aqui em cima.';
const CLEAR_FILTERS_LABEL = 'Limpar filtros';
const UNKNOWN_CATEGORY_NAME = 'Esta categoria';
const CATEGORIES_ERROR = 'Não foi possível carregar as categorias.';
const LABEL_SKELETON_WIDTH = 120;

export interface MenuCategoryScreenProps {
  categoryId: number;
}

// O fim da lista de linhas do celular; o tablet leva o respiro na própria grade.
const Body = styled('div')({
  paddingBlockEnd: spacingScale.lg,
  [`@media ${tabletShellMediaQuery}`]: {
    paddingBlockEnd: 0,
  },
});

// A altura do `control-md`, como a das chips de categoria que o Filtros precede.
const RailFiltersControl = styled(FiltersControl)({
  minBlockSize: controlSizes.md.height,
  flexShrink: 0,
});

const NoticeSlot = styled('div')({
  paddingBlockStart: categoryRailMetrics.paddingBlockStart,
  paddingInline: categoryRailMetrics.paddingInline,
  ...tabletGutter('paddingInline'),
});

// No tablet o vazio ocupa a região e se centra nela (artboard `Estados · tablet vazio`).
const EmptySlot = styled('div')({
  [`@media ${tabletShellMediaQuery}`]: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    minBlockSize: '100%',
    boxSizing: 'border-box',
    padding: productGridMetrics.emptyPadding,
  },
});

// No tablet a trilha fixa já deixa 16 embaixo; no celular ela não deixa nada, e o rótulo leva o mesmo respiro (16 + 4,
// como no artboard), para colar na lista que ele nomeia e não na trilha.
const labelMarginBlockStart = {
  marginBlockStart: spacingScale.md + searchSectionMetrics.labelMarginBlockStart,
  [`@media ${tabletShellMediaQuery}`]: {
    marginBlockStart: searchSectionMetrics.labelMarginBlockStart,
  },
} as const;

const SectionLabel = styled('h2')(
  ({ theme }) => ({
    margin: 0,
    paddingInline: searchSectionMetrics.bodyPaddingInline,
    fontFamily: fontFamilies.text,
    fontSize: pxToRem(searchSectionMetrics.labelFontSize),
    fontWeight: searchSectionMetrics.labelFontWeight,
    lineHeight: searchSectionMetrics.labelLineHeight,
    letterSpacing: searchSectionMetrics.labelLetterSpacing,
    textTransform: 'uppercase',
    color: theme.vars.palette.surface.muted,
  }),
  labelMarginBlockStart,
  tabletGutter('paddingInline')
);

const SkeletonLabelSlot = styled('div')(
  { paddingInline: searchSectionMetrics.bodyPaddingInline },
  labelMarginBlockStart,
  tabletGutter('paddingInline')
);

const MenuCategoryScreen: React.FC<MenuCategoryScreenProps> = ({ categoryId }) => {
  const searchParams = useSearchParams();
  const searchString = searchParams.toString();
  // Lido no cliente: o `pushState` da folha de filtros não passa pelo servidor, e o endereço é a única fonte.
  const filters = useMemo(
    () => parseCategoryFilters(searchParamsToSource(new URLSearchParams(searchString))),
    [searchString]
  );
  const recutHref = buildCategoryHref(categoryId, filters);
  const { query, products, total } = useCategoryProducts(categoryId, filters);
  const screen = useQueryScreenState(query);
  const categories = useMenuCategories();
  const isOffline = useIsOffline();
  const { regionRef, scrollerRef, isTablet } = useMenuScreenScroller();
  const lastRecutHref = useRef(recutHref);

  const visibleCategories = selectVisibleCategories(categories.data ?? []);
  const category = visibleCategories.find(item => item.id === categoryId);
  const otherCategory = visibleCategories.find(item => item.id !== categoryId);

  const { fetchNextPage } = query;
  const loadMore = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  const sentinelRef = useLoadMore(
    query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError && !isOffline,
    loadMore,
    scrollerRef
  );

  // Trocar de categoria ou de filtro não remonta a tela e quem rola (a região no tablet, o shell no celular) continua
  // onde estava.
  useEffect(() => {
    if (lastRecutHref.current === recutHref) {
      return;
    }

    lastRecutHref.current = recutHref;
    scrollerRef.current?.scrollTo({ top: 0, behavior: resolveScrollBehavior() });
  }, [recutHref, scrollerRef]);

  const clearFilters = useCallback(() => {
    window.history.pushState(null, '', withCategoryHref(window.location.search, categoryId, emptyCategoryFilters));
  }, [categoryId]);

  const surface = useMemo(() => categoryFiltersSurface(categoryId), [categoryId]);
  const searchFilters = useMemo(() => categoryFiltersToSearch(categoryId, filters), [categoryId, filters]);
  // A categoria não é editável aqui: não há faceta de categoria para a folha reaproveitar.
  const appliedSummary = useMemo(() => (total === null ? null : { total, categoryFacets: [] }), [total]);
  const applyFilters = useCallback(
    (next: SearchFilters) => {
      window.history.pushState(
        null,
        '',
        withCategoryHref(window.location.search, categoryId, {
          sort: next.sort,
          includeIngredients: next.includeIngredients,
          excludeIngredients: next.excludeIngredients,
        })
      );
    },
    [categoryId]
  );

  const isFiltered = hasCategoryFilters(filters);
  const showsBestSellerBadge =
    resolveCategorySort(filters) === CATEGORY_DEFAULT_SORT &&
    filters.includeIngredients.length === 0 &&
    filters.excludeIngredients.length === 0;
  const firstPublicId = products[0]?.public_id;
  const renderItem = useCallback(
    (product: ProductSummary) => (
      <CategoryProductItem
        product={product}
        isBestSeller={showsBestSellerBadge && product.public_id === firstPublicId}
      />
    ),
    [showsBestSellerBadge, firstPublicId]
  );

  const categoryName = category?.name ?? UNKNOWN_CATEGORY_NAME;

  const filtersControl = (
    <RailFiltersControl
      surface={surface}
      filters={searchFilters}
      appliedSummary={appliedSummary}
      onApply={applyFilters}
    />
  );
  const railWithFilters = (
    <MenuCategoryRail
      categories={visibleCategories}
      currentCategoryId={categoryId}
      leading={filtersControl}
      trailing={<MenuSearchChip />}
    />
  );
  const railWithoutFilters = (
    <MenuCategoryRail categories={visibleCategories} currentCategoryId={categoryId} trailing={<MenuSearchChip />} />
  );

  const categoriesErrorRail =
    categories.isError && categories.data === undefined ? (
      <NoticeSlot>
        <InlineError
          message={CATEGORIES_ERROR}
          onRetry={() => void categories.refetch()}
          isRetrying={categories.isFetching}
        />
      </NoticeSlot>
    ) : null;

  if (screen.view === 'error') {
    return (
      <MenuScreenLayout header={categoriesErrorRail ?? railWithoutFilters} regionRef={regionRef}>
        <RouteErrorState
          error={screen.error}
          failureStreak={screen.failureStreak}
          onRetry={screen.retry}
          title={MENU_ERROR_TITLE}
          description={MENU_ERROR_DESCRIPTION}
        />
      </MenuScreenLayout>
    );
  }

  if (screen.view === 'skeleton') {
    return (
      <MenuScreenLayout header={categoriesErrorRail ?? railWithFilters} regionRef={regionRef}>
        <SkeletonLabelSlot>
          <Skeleton variant="text" width={LABEL_SKELETON_WIDTH} height={searchSectionMetrics.labelFontSize} />
        </SkeletonLabelSlot>
        <PhoneOnly>
          <CategoryListSkeleton />
        </PhoneOnly>
        <ProductGridSkeleton />
      </MenuScreenLayout>
    );
  }

  // Sem produto visível mas com página seguinte (a primeira pode vir só com desativados), a lista segue com a sentinela.
  if (products.length === 0 && !query.hasNextPage) {
    return (
      <MenuScreenLayout header={categoriesErrorRail ?? railWithFilters} regionRef={regionRef}>
        <EmptySlot>
          <EmptyState
            icon="restaurant_menu"
            title={isFiltered ? EMPTY_FILTERED_TITLE : EMPTY_TITLE}
            description={
              isFiltered
                ? EMPTY_FILTERED_DESCRIPTION
                : `${categoryName} está sem itens no momento. Escolha outra categoria aqui em cima — ou chame o garçom se quiser pedir algo que não está no cardápio.`
            }
            action={
              isFiltered ? (
                <Button variant="primary" onClick={clearFilters}>
                  {CLEAR_FILTERS_LABEL}
                </Button>
              ) : otherCategory ? (
                <Button variant="primary" component={Link} href={categoryRouteHref(otherCategory.id)}>
                  {`Ver ${otherCategory.name}`}
                </Button>
              ) : undefined
            }
          />
        </EmptySlot>
      </MenuScreenLayout>
    );
  }

  const count = total ?? products.length;

  return (
    <MenuScreenLayout header={categoriesErrorRail ?? railWithFilters} regionRef={regionRef}>
      <Body>
        <SectionLabel>{`${categoryName} · ${count} ${count === 1 ? 'item' : 'itens'}`}</SectionLabel>
        {query.isRefetchError && (
          <NoticeSlot>
            <InlineError message={MENU_REFRESH_ERROR} onRetry={screen.retry} isRetrying={query.isFetching} />
          </NoticeSlot>
        )}
        <CategoryProductList
          products={products}
          renderItem={renderItem}
          isFetchingNextPage={query.isFetchingNextPage}
          hasNextPage={query.hasNextPage}
          nextPageError={query.isFetchNextPageError}
          onRetryNextPage={loadMore}
          sentinelRef={sentinelRef}
          variant={isTablet ? 'grid' : 'list'}
        />
      </Body>
    </MenuScreenLayout>
  );
};

export default MenuCategoryScreen;
