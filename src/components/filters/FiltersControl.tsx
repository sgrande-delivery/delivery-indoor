'use client';

import React, { useCallback, useState } from 'react';
import { SearchFilters } from '@/helpers/search-params';
import { SearchPendingSummary } from '@/types/search';
import { countAppliedFilters } from './filters-count';
import { FiltersSurface } from './filters-surface';
import FiltersChip from './FiltersChip';
import FiltersSheet from './FiltersSheet';

export interface FiltersControlProps {
  surface: FiltersSurface;
  filters: SearchFilters;
  appliedSummary: SearchPendingSummary | null;
  onApply: (filters: SearchFilters) => void;
  /** Vai para o botão: quem o põe na tela dá a altura e o encolhimento. */
  className?: string;
}

/** O botão Filtros e a folha que ele abre; o estado de abertura é só daqui, e a tela dá a descrição (`surface`). */
const FiltersControl: React.FC<FiltersControlProps> = ({ surface, filters, appliedSummary, onApply, className }) => {
  const [isOpen, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <FiltersChip
        className={className}
        count={countAppliedFilters(filters, surface)}
        isSheetOpen={isOpen}
        onOpen={() => setOpen(true)}
      />
      <FiltersSheet
        open={isOpen}
        filters={filters}
        surface={surface}
        appliedSummary={appliedSummary}
        onApply={onApply}
        onClose={close}
      />
    </>
  );
};

export default FiltersControl;
