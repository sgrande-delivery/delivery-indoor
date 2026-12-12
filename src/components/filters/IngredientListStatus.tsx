'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import InlineError from '@/components/error/InlineError';
import { Skeleton } from '@/components/ui';
import { resolveErrorCode } from '@/services/http-error-code';
import { fontFamilies, pxToRem } from '@/theme';
import { filtersMetrics } from './filters-metrics';
import { FilterChipList } from './FilterSection';

const ERROR_MESSAGE = 'Não foi possível carregar os ingredientes.';

export interface IngredientListStatusProps {
  /** A lista falhou e não há o que mostrar. */
  error: unknown;
  isLoading: boolean;
  isRetrying: boolean;
  /** Vazio: sem ingrediente nenhum, ou nenhum com o termo. */
  term: string;
  onRetry: () => void;
}

const Status = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: filtersMetrics.section.gap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(filtersMetrics.section.legendFontSize),
  color: theme.vars.palette.surface.muted,
}));

/** O que a seção diz quando não há chips: carregando, falha ou vazio. */
const IngredientListStatus: React.FC<IngredientListStatusProps> = ({ error, isLoading, isRetrying, term, onRetry }) => {
  if (error) {
    return (
      <Status>
        <InlineError message={ERROR_MESSAGE} onRetry={onRetry} isRetrying={isRetrying} />
        <small>{resolveErrorCode(error)}</small>
      </Status>
    );
  }

  if (isLoading) {
    return (
      <FilterChipList aria-busy>
        {Array.from({ length: filtersMetrics.skeletonChips }, (_, index) => (
          <Skeleton
            key={index}
            variant="rect"
            width={filtersMetrics.skeletonChipInlineSize}
            height={filtersMetrics.skeletonChipBlockSize}
          />
        ))}
      </FilterChipList>
    );
  }

  return <Status>{term === '' ? 'Nenhum ingrediente' : `Nenhum ingrediente com “${term}”`}</Status>;
};

export default IngredientListStatus;
