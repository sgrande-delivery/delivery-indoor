'use client';

import React from 'react';
import { SearchFacetCategory } from '@/types/product-page';
import FilterChip from './FilterChip';

export interface CategoryFacetChipProps {
  facet: SearchFacetCategory;
  isSelected: boolean;
  /** Tocar na marcada a tira (`null`). */
  onSelect: (categoryId: number | null) => void;
}

const CategoryFacetChip: React.FC<CategoryFacetChipProps> = ({ facet, isSelected, onSelect }) => {
  return (
    <FilterChip
      label={facet.name}
      count={facet.count}
      aria-label={`${facet.name}, ${facet.count} ${facet.count === 1 ? 'resultado' : 'resultados'}`}
      tone={isSelected ? 'solid' : 'neutral'}
      selected={isSelected}
      onClick={() => onSelect(isSelected ? null : facet.id)}
    />
  );
};

export default CategoryFacetChip;
