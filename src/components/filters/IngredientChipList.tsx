'use client';

import React from 'react';
import { SearchFilters } from '@/helpers/search-params';
import { Ingredient } from '@/types/ingredient';
import { FilterChipList } from './FilterSection';
import IngredientChip from './IngredientChip';
import { isIngredientCycleBlocked, resolveIngredientState } from './ingredient-tri-state';
import RevealMoreAction from './RevealMoreAction';

const COLLAPSE_LABEL = 'ver menos';

export interface IngredientChipListProps {
  ingredients: Ingredient[];
  filters: SearchFilters;
  labelId: string;
  hiddenCount: number;
  canCollapse: boolean;
  onCycle: (id: string) => void;
  onReveal: () => void;
  onCollapse: () => void;
}

const IngredientChipList: React.FC<IngredientChipListProps> = ({
  ingredients,
  filters,
  labelId,
  hiddenCount,
  canCollapse,
  onCycle,
  onReveal,
  onCollapse,
}) => {
  return (
    <FilterChipList role="group" aria-labelledby={labelId}>
      {ingredients.map(ingredient => (
        <IngredientChip
          key={ingredient.id}
          ingredient={ingredient}
          state={resolveIngredientState(filters, ingredient.id)}
          isBlocked={isIngredientCycleBlocked(filters, ingredient.id)}
          onCycle={onCycle}
        />
      ))}
      {hiddenCount > 0 && (
        <RevealMoreAction
          label={`+ ${hiddenCount} ${hiddenCount === 1 ? 'outro' : 'outros'}`}
          accessibleLabel={`mais ${hiddenCount} ${hiddenCount === 1 ? 'ingrediente' : 'ingredientes'}`}
          isExpanded={false}
          onToggle={onReveal}
        />
      )}
      {canCollapse && <RevealMoreAction label={COLLAPSE_LABEL} isExpanded onToggle={onCollapse} />}
    </FilterChipList>
  );
};

export default IngredientChipList;
