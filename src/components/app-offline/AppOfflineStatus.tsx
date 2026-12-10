'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { appOfflineMetrics, fontFamilies, pxToRem } from '@/theme';

const LABEL = 'Fora do ar';

const { badge } = appOfflineMetrics;

const Root = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: badge.gap,
  paddingBlock: badge.paddingBlock,
  paddingInline: badge.paddingInline,
  borderRadius: badge.radius,
  backgroundColor: theme.vars.palette.surface.field,
  color: theme.vars.palette.surface.muted,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(badge.fontSize),
  fontWeight: badge.fontWeight,
  lineHeight: 1,
  letterSpacing: badge.letterSpacing,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
}));

const Dot = styled('span')(({ theme }) => ({
  display: 'inline-block',
  flexShrink: 0,
  inlineSize: badge.dotSize,
  blockSize: badge.dotSize,
  borderRadius: '50%',
  backgroundColor: theme.vars.palette.surface.muted,
}));

// O selo `Fora do ar`: pill neutra em `field`/`muted` com o ponto apagado. Não é o `Badge` do design
// system — nenhuma das variantes é neutra com ponto. O ponto é decorativo; o texto é o dado.
const AppOfflineStatus: React.FC = () => {
  return (
    <Root>
      <Dot aria-hidden />
      {LABEL}
    </Root>
  );
};

export default AppOfflineStatus;
