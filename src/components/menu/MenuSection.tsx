'use client';

import React, { useCallback, useState } from 'react';
import { useLoadMore } from '@/hooks/use-load-more';
import { categoryRouteHref } from '@/routes/app-routes';
import { MenuCategory } from '@/types/menu-category';
import { categoryRailSkeletonCard } from './category-rail-skeleton';
import HomeRailError from './HomeRailError';
import HomeRailSkeleton from './HomeRailSkeleton';
import HomeSectionHeader from './HomeSectionHeader';
import MenuProductCard from './MenuProductCard';
import MenuRail from './MenuRail';
import RailSeeAllLink from './RailSeeAllLink';
import { SEE_ALL_LABEL } from './menu-copy';
import { sectionElementId } from './menu-sections';
import { useCategoryRail } from './use-category-rail';

export interface MenuSectionProps {
  category: MenuCategory;
  scrollerRef: React.RefObject<HTMLElement | null>;
}

/** Dona da própria requisição: só pede quando a seção chega perto da tela, e pede uma vez. */
const MenuSection: React.FC<MenuSectionProps> = ({ category, scrollerRef }) => {
  const [requested, setRequested] = useState(false);
  const requestRail = useCallback(() => setRequested(true), []);
  const sentinelRef = useLoadMore(!requested, requestRail, scrollerRef);
  const rail = useCategoryRail(category.id, requested);

  const id = sectionElementId(category.id);
  const titleId = `${id}-title`;

  if (rail.isLoading) {
    return (
      <div ref={sentinelRef}>
        <HomeRailSkeleton cardWidth={categoryRailSkeletonCard.width} cardHeight={categoryRailSkeletonCard.height} />
      </div>
    );
  }

  if (rail.isError) {
    return (
      <section ref={sentinelRef} id={id} aria-labelledby={titleId}>
        <HomeSectionHeader id={titleId} title={category.name} />
        <HomeRailError onRetry={rail.onRetry} belowHeader />
      </section>
    );
  }

  // Vazio vindo do cache antes de a trilha ser pedida: a sentinela fica, sem altura, para o dado velho revalidar.
  if (rail.items.length === 0) {
    return requested ? null : <div ref={sentinelRef} />;
  }

  return (
    <section ref={sentinelRef} id={id} aria-labelledby={titleId}>
      <HomeSectionHeader id={titleId} title={category.name} />
      <MenuRail>
        {rail.items.map(product => (
          <MenuProductCard key={product.public_id} product={product} />
        ))}
        {rail.hasMore && (
          <RailSeeAllLink href={categoryRouteHref(category.id)} label={SEE_ALL_LABEL} describedBy={titleId} />
        )}
      </MenuRail>
    </section>
  );
};

export default MenuSection;
