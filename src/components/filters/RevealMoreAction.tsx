'use client';

import React from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { focusRing, fontFamilies, pxToRem } from '@/theme';
import { filtersMetrics } from './filters-metrics';

export interface RevealMoreActionProps {
  label: string;
  accessibleLabel?: string;
  isExpanded: boolean;
  onToggle: () => void;
}

const Root = styled(ButtonBase)(({ theme }) => ({
  flexShrink: 0,
  minBlockSize: filtersMetrics.reveal.minBlockSize,
  paddingInline: filtersMetrics.reveal.paddingInline,
  borderRadius: filtersMetrics.reveal.radius,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(filtersMetrics.reveal.fontSize),
  fontWeight: filtersMetrics.reveal.fontWeight,
  whiteSpace: 'nowrap',
  color: theme.vars.palette.brand.text,
  '&.Mui-focusVisible': {
    outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
    outlineOffset: focusRing.offset,
  },
}));

/** "+ N outros" / "ver menos": texto de marca dentro da linha de chips, sem pele de chip. */
const RevealMoreAction: React.FC<RevealMoreActionProps> = ({ label, accessibleLabel, isExpanded, onToggle }) => {
  return (
    <Root aria-label={accessibleLabel} aria-expanded={isExpanded} onClick={onToggle}>
      {label}
    </Root>
  );
};

export default RevealMoreAction;
