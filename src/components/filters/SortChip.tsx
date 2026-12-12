'use client';

import React from 'react';
import { ProductSort } from '@/types/product-page';
import FilterChip from './FilterChip';
import { SortOption } from './sort-options';

export interface SortChipProps {
  option: SortOption;
  isSelected: boolean;
  onSelect: (sort: ProductSort) => void;
}

const SortChip: React.FC<SortChipProps> = ({ option, isSelected, onSelect }) => {
  return (
    <FilterChip
      label={option.label}
      tone={isSelected ? 'solid' : 'neutral'}
      selected={isSelected}
      onClick={() => onSelect(option.sort)}
    />
  );
};

export default SortChip;
