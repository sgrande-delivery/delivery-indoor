'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Chip } from '@/components/ui';
import { pxToRem } from '@/theme';
import { filtersMetrics } from './filters-metrics';

const FILTERS_LABEL = 'Filtros';

export interface FiltersChipProps {
  /** Quantos filtros estão aplicados: vira a pastilha, e some em zero. */
  count: number;
  isSheetOpen: boolean;
  onOpen: () => void;
  className?: string;
}

// A pastilha diz quantos, e sozinha não diz de quê. O rótulo visível continua sendo prefixo do acessível.
export function filtersAccessibleLabel(count: number): string {
  if (count === 0) {
    return FILTERS_LABEL;
  }

  return `${FILTERS_LABEL} — ${count} ${count === 1 ? 'aplicado' : 'aplicados'}`;
}

const Trigger = styled(Chip)({
  paddingBlock: 0,
  paddingInline: filtersMetrics.trigger.paddingInline,
  fontSize: pxToRem(filtersMetrics.trigger.fontSize),
  fontWeight: filtersMetrics.trigger.fontWeight,
  gap: filtersMetrics.chip.gap,
}) as typeof Chip;

/** O `Chip` de marca com o papel ARIA de quem abre um diálogo. A altura vem de quem o põe na tela. */
const FiltersChip: React.FC<FiltersChipProps> = ({ count, isSheetOpen, onOpen, className }) => {
  return (
    <Trigger
      className={className}
      label={FILTERS_LABEL}
      aria-label={filtersAccessibleLabel(count)}
      icon="tune"
      tone="brand"
      padding="sm"
      badge={count > 0 ? count : undefined}
      aria-haspopup="dialog"
      aria-expanded={isSheetOpen}
      onClick={onOpen}
    />
  );
};

export default FiltersChip;
