'use client';

import React from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { focusRing, fontFamilies, fontWeights, interactionOpacities, pxToRem } from '@/theme';
import { paymentOptionMetrics } from '../board-payment-metrics';
import { amountMetrics } from './amount-metrics';
import type { AmountSegmentView } from './amount-copy';

export interface AmountSegmentProps {
  view: AmountSegmentView;
  checked: boolean;
  tabIndex: number;
  onSelect: () => void;
}

const Root = styled(ButtonBase, {
  shouldForwardProp: prop => prop !== 'isChecked',
})<{ isChecked: boolean }>(({ theme, isChecked }) => ({
  flex: 1,
  minInlineSize: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: amountMetrics.segmentGap,
  minBlockSize: amountMetrics.segmentMinBlockSize,
  paddingInline: amountMetrics.segmentPaddingInline,
  borderRadius: amountMetrics.segmentRadius,
  border: `${isChecked ? paymentOptionMetrics.selectedBorderWidth : paymentOptionMetrics.idleBorderWidth}px solid ${
    isChecked ? theme.vars.palette.primary.main : theme.vars.palette.surface.line
  }`,
  backgroundColor: isChecked
    ? `rgba(${theme.vars.palette.primary.mainChannel} / ${interactionOpacities.tint})`
    : theme.vars.palette.surface.card,
  transition: theme.transitions.create(['border-color', 'background-color']),
  '&.Mui-focusVisible': {
    outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
    outlineOffset: focusRing.insetOffset,
  },
}));

const Value = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(amountMetrics.segmentValueFontSize),
  fontWeight: fontWeights.extraBold,
  color: theme.vars.palette.surface.ink,
}));

const Label = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(amountMetrics.segmentLabelFontSize),
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.muted,
}));

/** O segmento do tablet em pé: o valor em cima (17/800) e o rótulo embaixo (13/700). */
const AmountSegment: React.FC<AmountSegmentProps> = ({ view, checked, tabIndex, onSelect }) => {
  return (
    <Root role="radio" aria-checked={checked} tabIndex={tabIndex} isChecked={checked} onClick={onSelect}>
      <Value>{view.value}</Value>
      <Label>{view.label}</Label>
    </Root>
  );
};

export default AmountSegment;
