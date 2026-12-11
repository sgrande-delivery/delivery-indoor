'use client';

import React from 'react';
import FilterChip from './FilterChip';
import FilterSection, { FilterChipList } from './FilterSection';

const SECTION_LABEL = 'Promoções';
const OFFERS_LABEL = 'Só promoções';

export interface OffersSectionProps {
  isOn: boolean;
  onToggle: () => void;
}

const OffersSection: React.FC<OffersSectionProps> = ({ isOn, onToggle }) => {
  return (
    <FilterSection label={SECTION_LABEL}>
      {labelId => (
        <FilterChipList role="group" aria-labelledby={labelId}>
          <FilterChip label={OFFERS_LABEL} tone={isOn ? 'solid' : 'neutral'} selected={isOn} onClick={onToggle} />
        </FilterChipList>
      )}
    </FilterSection>
  );
};

export default OffersSection;
