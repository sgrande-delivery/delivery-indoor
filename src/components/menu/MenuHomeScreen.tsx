'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import InlineError from '@/components/error/InlineError';
import RouteErrorState from '@/components/error/RouteErrorState';
import { EmptyState } from '@/components/ui';
import { useBranding } from '@/hooks/use-branding';
import { useQueryScreenState } from '@/hooks/use-query-screen-state';
import { useRestaurant } from '@/hooks/use-restaurant';
import { appShellMetrics, categoryRailMetrics, spacingScale } from '@/theme';
import HomeHeader from './HomeHeader';
import HomeHeaderSkeleton from './HomeHeaderSkeleton';
import HomeOfferRail from './HomeOfferRail';
import HomeProductRail from './HomeProductRail';
import MenuCategoryRail from './MenuCategoryRail';
import MenuHero from './MenuHero';
import MenuHeroSkeleton from './MenuHeroSkeleton';
import MenuScreenLayout from './MenuScreenLayout';
import MenuSearchChip from './MenuSearchChip';
import MenuSectionList from './MenuSectionList';
import MenuSkeleton from './MenuSkeleton';
import PhoneOnly from './PhoneOnly';
import TabletOnly from './TabletOnly';
import { MENU_ERROR_DESCRIPTION, MENU_ERROR_TITLE, MENU_REFRESH_ERROR } from './menu-copy';
import { useMenuHome } from './use-menu-home';
import { tabletGutter } from './tablet-gutter';

const EMPTY_TITLE = 'Nenhum produto para mostrar';
const EMPTY_DESCRIPTION = 'O cardápio da mesa está sem itens no momento. Chame o garçom se quiser pedir algo.';
const CATEGORIES_ERROR = 'Não foi possível carregar as categorias.';
const PHONE_COVER_SIZES = `(max-width: ${appShellMetrics.maxInlineSize}px) 100vw, ${appShellMetrics.maxInlineSize}px`;
const TABLET_COVER_SIZES = '100vw';

// A navegação inferior é irmã da região de conteúdo no shell; este respiro é só o fim da última trilha.
const Root = styled('div')({
  paddingBlockEnd: spacingScale.lg,
});

const NoticeSlot = styled('div')(
  {
    paddingBlockStart: categoryRailMetrics.paddingBlockStart,
    paddingInline: categoryRailMetrics.paddingInline,
  },
  tabletGutter('paddingInline')
);

const MenuHomeScreen: React.FC = () => {
  const home = useMenuHome();
  const screen = useQueryScreenState(home.products);
  const branding = useBranding();
  const restaurant = useRestaurant();
  // A mesma leitura que trava o envio (`use-send-block.ts`): o chip e o CTA não divergem.
  const isKitchenOpen = restaurant.data?.is_kitchen_open ?? null;
  const { categories } = home;

  if (screen.view === 'skeleton') {
    return <MenuSkeleton />;
  }

  if (screen.view === 'error') {
    return (
      <RouteErrorState
        error={screen.error}
        failureStreak={screen.failureStreak}
        onRetry={screen.retry}
        title={MENU_ERROR_TITLE}
        description={MENU_ERROR_DESCRIPTION}
      />
    );
  }

  const rail =
    categories.isError && categories.data === undefined ? (
      <NoticeSlot>
        <InlineError
          message={CATEGORIES_ERROR}
          onRetry={() => void categories.refetch()}
          isRetrying={categories.isFetching}
        />
      </NoticeSlot>
    ) : (
      <MenuCategoryRail categories={home.visibleCategories} currentCategoryId={null} trailing={<MenuSearchChip />} />
    );

  return (
    <MenuScreenLayout
      header={
        <>
          {/* O banner monta duas vezes, um por formato, escolhido por CSS: um nó só não ocupa as duas posições sem hook de media query. */}
          <PhoneOnly>
            {branding ? (
              <>
                <HomeHeader
                  title={branding.title}
                  description={branding.description}
                  logoUrl={branding.logoThumbUrl}
                  isKitchenOpen={isKitchenOpen}
                />
                <MenuHero
                  coverUrl={branding.coverMobileUrl ?? branding.coverDesktopUrl}
                  isKitchenOpen={isKitchenOpen}
                  sizes={PHONE_COVER_SIZES}
                />
              </>
            ) : (
              <>
                <HomeHeaderSkeleton />
                <MenuHeroSkeleton />
              </>
            )}
          </PhoneOnly>
          {screen.isRefreshFailed && (
            <NoticeSlot>
              <InlineError message={MENU_REFRESH_ERROR} onRetry={screen.retry} isRetrying={home.products.isFetching} />
            </NoticeSlot>
          )}
          {rail}
        </>
      }
    >
      <Root>
        <TabletOnly>
          {branding ? (
            <MenuHero
              coverUrl={branding.coverDesktopUrl ?? branding.coverMobileUrl}
              isKitchenOpen={isKitchenOpen}
              sizes={TABLET_COVER_SIZES}
            />
          ) : (
            <MenuHeroSkeleton />
          )}
        </TabletOnly>
        <HomeOfferRail {...home.offers} />
        <HomeProductRail id="menu-most-ordered" title="Mais pedidos" {...home.mostOrdered} />
        <MenuSectionList sections={home.sections} />
        {home.sections.length === 0 && (
          <EmptyState icon="restaurant_menu" title={EMPTY_TITLE} description={EMPTY_DESCRIPTION} />
        )}
      </Root>
    </MenuScreenLayout>
  );
};

export default MenuHomeScreen;
