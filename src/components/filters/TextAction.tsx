'use client';

import React from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { focusRing, fontFamilies, interactionOpacities, pxToRem } from '@/theme';
import { filtersMetrics } from './filters-metrics';

export interface TextActionProps {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

const Root = styled(ButtonBase)(({ theme }) => ({
  flexShrink: 0,
  minBlockSize: filtersMetrics.reveal.minBlockSize,
  paddingInline: filtersMetrics.header.actionPaddingInline,
  borderRadius: filtersMetrics.reveal.radius,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(filtersMetrics.header.actionFontSize),
  fontWeight: filtersMetrics.header.actionFontWeight,
  color: theme.vars.palette.surface.muted,
  '&.Mui-focusVisible': {
    outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
    outlineOffset: focusRing.offset,
  },
  '&.Mui-disabled': {
    opacity: interactionOpacities.disabled,
  },
}));

/** A ação de texto do cabeçalho da folha ("limpar tudo"), com o alvo de toque de 44. */
const TextAction: React.FC<TextActionProps> = ({ label, disabled = false, onClick }) => {
  return (
    <Root disabled={disabled} onClick={onClick}>
      {label}
    </Root>
  );
};

export default TextAction;
