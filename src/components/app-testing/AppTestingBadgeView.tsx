'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import Icon from '@/components/ui/Icon';
import { appTestingMetrics, fontFamilies, pxToRem } from '@/theme';

const LABEL = 'Teste';

const { badge } = appTestingMetrics;

const Root = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: badge.gap,
  paddingBlock: badge.paddingBlock,
  paddingInline: badge.paddingInline,
  borderRadius: badge.radius,
  backgroundColor: theme.vars.palette.secondary.main,
  color: theme.vars.palette.secondary.contrastText,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(badge.fontSize),
  fontWeight: badge.fontWeight,
  lineHeight: 1,
  letterSpacing: badge.letterSpacing,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
}));

const AppTestingBadgeView: React.FC = () => {
  return (
    <Root>
      <Icon name="science" fill size={badge.iconSize} />
      {LABEL}
    </Root>
  );
};

export default AppTestingBadgeView;
