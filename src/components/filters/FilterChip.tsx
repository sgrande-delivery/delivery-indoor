'use client';

import { styled } from '@mui/material/styles';
import { Chip } from '@/components/ui';
import { pxToRem } from '@/theme';
import { filtersMetrics } from './filters-metrics';

/** A chip da folha: o `Chip` do DS com o alvo de toque de 44 e o corpo de 13 que o protótipo desenha. */
const FilterChip = styled(Chip)({
  minBlockSize: filtersMetrics.chip.minBlockSize,
  paddingBlock: 0,
  paddingInline: filtersMetrics.chip.paddingInline,
  gap: filtersMetrics.chip.gap,
  fontSize: pxToRem(filtersMetrics.chip.fontSize),
}) as typeof Chip;

export default FilterChip;
