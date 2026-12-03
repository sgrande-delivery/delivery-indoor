'use client';

import React from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { Icon } from '@/components/ui';
import { elevations, focusRing, fontFamilies, fontWeights, pxToRem } from '@/theme';
import { paymentOptionMetrics } from '../board-payment-metrics';
import { amountMetrics } from './amount-metrics';
import type { AmountRowView } from './amount-copy';

export interface AmountOptionItemProps {
  view: AmountRowView;
  checked: boolean;
  tabIndex: number;
  onSelect: () => void;
}

const metrics = paymentOptionMetrics.page;

const Root = styled(ButtonBase, {
  shouldForwardProp: prop => prop !== 'isChecked',
})<{ isChecked: boolean }>(({ theme, isChecked }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: metrics.gap,
  inlineSize: '100%',
  minBlockSize: metrics.minBlockSize,
  paddingBlock: metrics.paddingBlock,
  paddingInline: metrics.paddingInline,
  textAlign: 'start',
  borderRadius: metrics.radius,
  border: `${isChecked ? paymentOptionMetrics.selectedBorderWidth : paymentOptionMetrics.idleBorderWidth}px solid ${
    isChecked ? theme.vars.palette.primary.main : theme.vars.palette.surface.line
  }`,
  backgroundColor: theme.vars.palette.surface.card,
  boxShadow: isChecked ? elevations.md : elevations.sm,
  transition: theme.transitions.create(['border-color', 'box-shadow']),
  '&.Mui-focusVisible': {
    outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
    outlineOffset: focusRing.insetOffset,
  },
}));

const Indicator = styled(Icon, {
  shouldForwardProp: prop => prop !== 'isChecked',
})<{ isChecked: boolean }>(({ theme, isChecked }) => ({
  flexShrink: 0,
  color: isChecked ? theme.vars.palette.primary.main : theme.vars.palette.surface.muted,
}));

const Body = styled('span')({
  flex: 1,
  minInlineSize: 0,
  display: 'flex',
  flexDirection: 'column',
  lineHeight: paymentOptionMetrics.lineHeight,
});

const Title = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(metrics.nameFontSize),
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
}));

const Support = styled('span')(({ theme }) => ({
  marginBlockStart: paymentOptionMetrics.supportMarginBlockStart,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(metrics.supportFontSize),
  color: theme.vars.palette.surface.muted,
}));

const Value = styled('span')(({ theme }) => ({
  flexShrink: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(amountMetrics.rowValueFontSize),
  fontWeight: fontWeights.extraBold,
  whiteSpace: 'nowrap',
  color: theme.vars.palette.surface.ink,
}));

/** A linha do celular: indicador à esquerda, título e apoio, valor à direita. O alvo de toque é a linha inteira. */
const AmountOptionItem: React.FC<AmountOptionItemProps> = ({ view, checked, tabIndex, onSelect }) => {
  return (
    <Root role="radio" aria-checked={checked} tabIndex={tabIndex} isChecked={checked} onClick={onSelect}>
      <Indicator
        name={checked ? 'radio_button_checked' : 'radio_button_unchecked'}
        size={amountMetrics.rowRadioSize}
        fill={checked}
        isChecked={checked}
      />
      <Body>
        <Title>{view.title}</Title>
        <Support>{view.support}</Support>
      </Body>
      <Value>{view.value}</Value>
    </Root>
  );
};

export default AmountOptionItem;
