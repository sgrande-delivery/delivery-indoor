'use client';

import React, { useMemo, useState } from 'react';
import { SearchFacetCategory } from '@/types/product-page';
import CategoryFacetChip from './CategoryFacetChip';
import FilterSection, { FilterChipList } from './FilterSection';
import RevealMoreAction from './RevealMoreAction';

const SECTION_LABEL = 'Categoria';
const COLLAPSE_LABEL = 'ver menos';

export interface CategoryFacetSectionProps {
  facets: SearchFacetCategory[];
  categoryId: number | null;
  onSelect: (categoryId: number | null) => void;
}

/** Só `count > 0` aparece, mais a categoria escolhida mesmo zerada: o cliente precisa poder desmarcá-la. */
export function selectVisibleFacets(facets: SearchFacetCategory[], categoryId: number | null): SearchFacetCategory[] {
  return facets.filter(facet => facet.count > 0 || facet.id === categoryId);
}

function pluralizeNoun(count: number): string {
  return `${count} ${count === 1 ? 'outra' : 'outras'}`;
}

/**
 * Seleção única: a api aceita um `category_id`, então marcar uma desmarca a outra, e tocar na marcada a tira. As
 * zeradas ficam atrás de "+ N outras" — uma busca estreita devolve dezenas delas ao lado de uma viva. O número é o que
 * o servidor calculou: a faceta ignora o próprio filtro de categoria, então recontar daria outro.
 */
const CategoryFacetSection: React.FC<CategoryFacetSectionProps> = ({ facets, categoryId, onSelect }) => {
  const [isRevealed, setIsRevealed] = useState(false);
  const visible = useMemo(
    () => (isRevealed ? facets : selectVisibleFacets(facets, categoryId)),
    [facets, categoryId, isRevealed]
  );
  const hiddenCount = facets.length - selectVisibleFacets(facets, categoryId).length;

  return (
    <FilterSection label={SECTION_LABEL}>
      {labelId => (
        <FilterChipList role="group" aria-labelledby={labelId}>
          {visible.map(facet => (
            <CategoryFacetChip key={facet.id} facet={facet} isSelected={facet.id === categoryId} onSelect={onSelect} />
          ))}
          {isRevealed && hiddenCount > 0 && (
            <RevealMoreAction label={COLLAPSE_LABEL} isExpanded onToggle={() => setIsRevealed(false)} />
          )}
          {!isRevealed && hiddenCount > 0 && (
            <RevealMoreAction
              label={`+ ${pluralizeNoun(hiddenCount)}`}
              accessibleLabel={`mais ${pluralizeNoun(hiddenCount)} categorias, sem resultado`}
              isExpanded={false}
              onToggle={() => setIsRevealed(true)}
            />
          )}
        </FilterChipList>
      )}
    </FilterSection>
  );
};

export default CategoryFacetSection;
