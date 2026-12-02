'use client';

import React from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { elevations, focusRing, fontFamilies, fontWeights, pxToRem } from '@/theme';
import { amountMetrics } from './amount-metrics';
import type { AmountTrackItemView } from './amount-copy';

export interface AmountSegmentedItemProps {
  view: AmountTrackItemView;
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
  minBlockSize: amountMetrics.trackItemBlockSize,
  paddingInline: amountMetrics.trackItemPaddingInline,
  borderRadius: amountMetrics.trackItemRadius,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(amountMetrics.trackItemFontSize),
  fontWeight: isChecked ? fontWeights.extraBold : fontWeights.bold,
  lineHeight: 1.25,
  color: theme.vars.palette.surface.ink,
  backgroundColor: isChecked ? theme.vars.palette.surface.card : 'transparent',
  boxShadow: isChecked ? elevations.sm : 'none',
  transition: theme.transitions.create(['background-color', 'box-shadow']),
  '&.Mui-focusVisible': {
    outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
    outlineOffset: focusRing.insetOffset,
  },
}));

const Support = styled('span')(({ theme }) => ({
  fontSize: pxToRem(amountMetrics.trackItemSupportFontSize),
  fontWeight: fontWeights.semiBold,
  color: theme.vars.palette.surface.muted,
}));

/** O item do controle segmentado do tablet deitado: o marcado vai em `card`, com sombra, sobre a trilha. */
const AmountSegmentedItem: React.FC<AmountSegmentedItemProps> = ({ view, checked, tabIndex, onSelect }) => {
  return (
    <Root role="radio" aria-checked={checked} tabIndex={tabIndex} isChecked={checked} onClick={onSelect}>
      {view.title}
      <Support>{view.support}</Support>
    </Root>
  );
};

export default AmountSegmentedItem;
