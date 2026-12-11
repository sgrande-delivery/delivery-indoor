'use client';

import React from 'react';
import { ProductSort } from '@/types/product-page';
import FilterSection, { FilterChipList } from './FilterSection';
import SortChip from './SortChip';
import { SortOption } from './sort-options';

const SECTION_LABEL = 'Ordenar por';

export interface SortSectionProps {
  options: readonly SortOption[];
  /** Já resolvida para o padrão da tela: uma sempre marcada. */
  sort: ProductSort;
  onSelect: (sort: ProductSort) => void;
}

const SortSection: React.FC<SortSectionProps> = ({ options, sort, onSelect }) => {
  return (
    <FilterSection label={SECTION_LABEL}>
      {labelId => (
        <FilterChipList role="group" aria-labelledby={labelId}>
          {options.map(option => (
            <SortChip key={option.sort} option={option} isSelected={option.sort === sort} onSelect={onSelect} />
          ))}
        </FilterChipList>
      )}
    </FilterSection>
  );
};

export default SortSection;
