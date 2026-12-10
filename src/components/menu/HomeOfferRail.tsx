'use client';

import React from 'react';
import { buildSearchHref, emptySearchFilters } from '@/helpers/search-params';
import HomeRailError from './HomeRailError';
import HomeRailSkeleton from './HomeRailSkeleton';
import HomeSectionHeader from './HomeSectionHeader';
import { HomeOffer } from './home-offers';
import HomeOfferItem from './HomeOfferItem';
import MenuRail from './MenuRail';
import RailSeeAllLink from './RailSeeAllLink';
import { SEE_ALL_OFFERS_LABEL } from './menu-copy';

const SECTION_ID = 'menu-offers';
const SECTION_TITLE = 'Ofertas';
// A mesma ordem da trilha (`fetchOfferProducts`): quem abre a lista continua vendo as maiores ofertas primeiro.
const OFFERS_SEARCH_HREF = buildSearchHref({ ...emptySearchFilters, onlyOffers: true, sort: 'discount_desc' });

export interface HomeOfferRailProps {
  items: HomeOffer[];
  /** `meta.has_more` da resposta das ofertas. */
  hasMore: boolean;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

const HomeOfferRail: React.FC<HomeOfferRailProps> = ({ items, hasMore, isLoading, isError, onRetry }) => {
  if (isLoading) {
    return <HomeRailSkeleton label="Carregando ofertas" compact />;
  }

  if (isError && items.length === 0) {
    return <HomeRailError onRetry={onRetry} />;
  }

  if (items.length === 0) {
    return null;
  }

  const titleId = `${SECTION_ID}-title`;

  return (
    <section id={SECTION_ID} aria-labelledby={titleId}>
      <HomeSectionHeader id={titleId} title={SECTION_TITLE} compact />
      <MenuRail>
        {items.map(offer => (
          <HomeOfferItem key={offer.publicId} offer={offer} />
        ))}
        {hasMore && <RailSeeAllLink href={OFFERS_SEARCH_HREF} label={SEE_ALL_OFFERS_LABEL} describedBy={titleId} />}
      </MenuRail>
    </section>
  );
};

export default HomeOfferRail;
