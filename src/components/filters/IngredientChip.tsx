'use client';

import React from 'react';
import { ChipTone, IconName } from '@/components/ui';
import { Ingredient } from '@/types/ingredient';
import FilterChip from './FilterChip';
import { IngredientState } from './ingredient-tri-state';

interface Skin {
  tone: ChipTone;
  icon?: IconName;
}

const skins: Record<IngredientState, Skin> = {
  neutral: { tone: 'neutral' },
  include: { tone: 'include', icon: 'add_circle' },
  exclude: { tone: 'exclude', icon: 'do_not_disturb_on' },
};

/** O estado entra no nome acessível, que é o que distingue os três: o ciclo não é um `aria-pressed`. */
export function ingredientAccessibleName(name: string, state: IngredientState): string {
  if (state === 'include') {
    return `com ${name}`;
  }

  return state === 'exclude' ? `sem ${name}` : name;
}

export interface IngredientChipProps {
  ingredient: Ingredient;
  state: IngredientState;
  isBlocked: boolean;
  onCycle: (id: string) => void;
}

const IngredientChip: React.FC<IngredientChipProps> = ({ ingredient, state, isBlocked, onCycle }) => {
  const skin = skins[state];

  return (
    <FilterChip
      label={ingredient.name}
      aria-label={ingredientAccessibleName(ingredient.name, state)}
      tone={skin.tone}
      icon={skin.icon}
      strikethrough={state === 'exclude'}
      disabled={isBlocked}
      onClick={() => onCycle(ingredient.id)}
    />
  );
};

export default IngredientChip;
