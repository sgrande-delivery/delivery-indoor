'use client';

import React, { useMemo, useState } from 'react';
import { styled } from '@mui/material/styles';
import { useIngredients } from '@/components/search/ingredients/use-ingredients';
import { pinChosenIngredients } from '@/components/search/ingredients/visible-ingredients';
import { VisuallyHidden } from '@/components/ui';
import { normalizeSearchTerm, SearchFilters } from '@/helpers/search-params';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { fontFamilies, pxToRem } from '@/theme';
import { Ingredient } from '@/types/ingredient';
import { filtersMetrics } from './filters-metrics';
import FilterSection from './FilterSection';
import { ingredientAccessibleName } from './IngredientChip';
import IngredientChipList from './IngredientChipList';
import IngredientListStatus from './IngredientListStatus';
import IngredientSearchField from './IngredientSearchField';
import { nextIngredientState, resolveIngredientState } from './ingredient-tri-state';

const SECTION_LABEL = 'Ingredientes';
const LEGEND = '1× incluir · 2× excluir';
const TERM_DEBOUNCE_MS = 300;

export interface IngredientSectionProps {
  filters: SearchFilters;
  onCycle: (ingredientId: string) => void;
}

const Legend = styled('span')(({ theme }) => ({
  flexShrink: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(filtersMetrics.section.legendFontSize),
  color: theme.vars.palette.surface.muted,
}));

/** A prévia: os primeiros nove, mais os escolhidos que ficariam fora dela, na ordem em que estão. */
function previewIngredients(all: Ingredient[], chosen: Set<string>): Ingredient[] {
  return all.filter((ingredient, index) => index < filtersMetrics.ingredientsPreview || chosen.has(ingredient.id));
}

const IngredientSection: React.FC<IngredientSectionProps> = ({ filters, onCycle }) => {
  const [term, setTerm] = useState('');
  const [isRevealed, setIsRevealed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const debouncedTerm = useDebouncedValue(normalizeSearchTerm(term), TERM_DEBOUNCE_MS);
  const ingredients = useIngredients(debouncedTerm);
  const catalog = useIngredients('').data;
  const chosenIds = useMemo(
    () => [...filters.includeIngredients, ...filters.excludeIngredients],
    [filters.includeIngredients, filters.excludeIngredients]
  );

  const all = useMemo(
    () => (ingredients.data ? pinChosenIngredients(ingredients.data, chosenIds, catalog ?? []) : undefined),
    [ingredients.data, chosenIds, catalog]
  );

  const isPreviewing = debouncedTerm === '' && !isRevealed;
  const visible = useMemo(
    () => (all && isPreviewing ? previewIngredients(all, new Set(chosenIds)) : all),
    [all, isPreviewing, chosenIds]
  );
  const hiddenCount = all && visible ? all.length - visible.length : 0;
  const canCollapse = debouncedTerm === '' && isRevealed && (all?.length ?? 0) > filtersMetrics.ingredientsPreview;

  const handleCycle = (id: string) => {
    const ingredient = all?.find(candidate => candidate.id === id);

    if (ingredient) {
      const next = nextIngredientState(resolveIngredientState(filters, id));

      setAnnouncement(ingredientAccessibleName(ingredient.name, next));
    }

    onCycle(id);
  };

  const hasList = visible !== undefined && visible.length > 0;

  return (
    <FilterSection label={SECTION_LABEL} aside={<Legend>{LEGEND}</Legend>}>
      {labelId => (
        <>
          <IngredientSearchField value={term} onChange={setTerm} />
          {hasList ? (
            <IngredientChipList
              ingredients={visible}
              filters={filters}
              labelId={labelId}
              hiddenCount={hiddenCount}
              canCollapse={canCollapse}
              onCycle={handleCycle}
              onReveal={() => setIsRevealed(true)}
              onCollapse={() => setIsRevealed(false)}
            />
          ) : (
            <IngredientListStatus
              error={all === undefined ? ingredients.error : null}
              isLoading={visible === undefined}
              isRetrying={ingredients.isFetching}
              term={debouncedTerm}
              onRetry={() => void ingredients.refetch()}
            />
          )}
          <VisuallyHidden role="status" aria-live="polite">
            {announcement}
          </VisuallyHidden>
        </>
      )}
    </FilterSection>
  );
};

export default IngredientSection;
