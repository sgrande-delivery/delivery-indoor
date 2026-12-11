'use client';

import React, { useCallback, useState } from 'react';
import { styled } from '@mui/material/styles';
import { countAppliedFilters } from '@/components/filters/filters-count';
import { searchFiltersSurface } from '@/components/filters/filters-surface';
import FiltersChip from '@/components/filters/FiltersChip';
import FiltersSheet from '@/components/filters/FiltersSheet';
import { SearchFilters } from '@/helpers/search-params';
import { SearchPendingSummary } from '@/types/search';
import { searchLayoutMetrics } from './search-metrics';

export interface SearchFiltersControlProps {
  filters: SearchFilters;
  appliedSummary: SearchPendingSummary | null;
  onApply: (filters: SearchFilters) => void;
}

// À direita do campo, na mesma altura dele; o campo é quem encolhe.
const Trigger = styled(FiltersChip)({
  blockSize: searchLayoutMetrics.fieldBlockSize,
  flexShrink: 0,
});

/** O botão Filtros do cabeçalho da busca e a folha que ele abre; o estado de abertura é só daqui. */
const SearchFiltersControl: React.FC<SearchFiltersControlProps> = ({ filters, appliedSummary, onApply }) => {
  const [isOpen, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <Trigger
        count={countAppliedFilters(filters, searchFiltersSurface)}
        isSheetOpen={isOpen}
        onOpen={() => setOpen(true)}
      />
      <FiltersSheet
        open={isOpen}
        filters={filters}
        surface={searchFiltersSurface}
        appliedSummary={appliedSummary}
        onApply={onApply}
        onClose={close}
      />
    </>
  );
};

export default SearchFiltersControl;
