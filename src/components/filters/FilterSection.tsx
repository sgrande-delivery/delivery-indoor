'use client';

import React, { useId } from 'react';
import { styled } from '@mui/material/styles';
import { fontFamilies, pxToRem } from '@/theme';
import { filtersMetrics } from './filters-metrics';

export interface FilterSectionProps {
  label: string;
  /** À direita do rótulo: a legenda dos ingredientes. */
  aside?: React.ReactNode;
  children: (labelId: string) => React.ReactNode;
}

const Root = styled('section')({
  display: 'flex',
  flexDirection: 'column',
  gap: filtersMetrics.section.gap,
});

const Header = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: filtersMetrics.section.gap,
});

const Label = styled('h3')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(filtersMetrics.section.labelFontSize),
  fontWeight: filtersMetrics.section.labelFontWeight,
  letterSpacing: filtersMetrics.section.labelLetterSpacing,
  textTransform: 'uppercase',
  color: theme.vars.palette.surface.muted,
}));

export const FilterChipList = styled('div')({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: filtersMetrics.chip.gap,
});

/** O rótulo de seção em caixa alta, com o corpo recebendo o id dele para nomear o grupo de chips. */
const FilterSection: React.FC<FilterSectionProps> = ({ label, aside, children }) => {
  const labelId = useId();

  return (
    <Root aria-labelledby={labelId}>
      <Header>
        <Label id={labelId}>{label}</Label>
        {aside}
      </Header>
      {children(labelId)}
    </Root>
  );
};

export default FilterSection;
