'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import Icon from '@/components/ui/Icon';
import { appTestingMetrics, focusRing, fontFamilies, pxToRem } from '@/theme';

const TITLE = 'App em fase de testes';
const SUBTITLE = 'Pedidos vão para a cozinha normalmente';
const LEARN_MORE = 'Saiba mais';
const LEARN_MORE_LABEL = 'Saiba mais sobre a fase de testes';

const TOUCH_TARGET = 44;
const TOUCH_TARGET_INLINE_BLEED = 8;

export interface AppTestingBannerProps {
  onLearnMore: () => void;
}

const { banner } = appTestingMetrics;

const Root = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: banner.gap,
  paddingBlock: banner.paddingBlock,
  paddingInlineStart: banner.paddingInlineStart,
  paddingInlineEnd: banner.paddingInlineEnd,
  backgroundColor: theme.vars.palette.secondary.main,
  color: theme.vars.palette.secondary.contrastText,
  fontFamily: fontFamilies.text,
}));

const Text = styled('div')({
  flex: 1,
  minWidth: 0,
  lineHeight: banner.lineHeight,
});

const Title = styled('div')({
  fontSize: pxToRem(banner.titleFontSize),
  fontWeight: banner.titleFontWeight,
});

const Subtitle = styled('div')({
  fontSize: pxToRem(banner.subtitleFontSize),
  fontWeight: banner.subtitleFontWeight,
});

// O anel de foco é `currentColor`: o `contrastText` da secundária mede pelo menos 3:1 sobre o fundo da faixa.
// O `::before` estende o alvo de toque a 44 px sem mexer no desenho do texto de 12 px.
const LearnMore = styled('button')({
  appearance: 'none',
  position: 'relative',
  flexShrink: 0,
  margin: 0,
  padding: 0,
  border: 0,
  background: 'none',
  color: 'inherit',
  fontFamily: 'inherit',
  fontSize: pxToRem(banner.linkFontSize),
  fontWeight: banner.linkFontWeight,
  lineHeight: banner.lineHeight,
  textDecoration: 'underline',
  textUnderlineOffset: banner.linkUnderlineOffset,
  cursor: 'pointer',
  '&::before': {
    content: '""',
    position: 'absolute',
    insetInline: -TOUCH_TARGET_INLINE_BLEED,
    insetBlockStart: '50%',
    blockSize: TOUCH_TARGET,
    transform: 'translateY(-50%)',
  },
  '&:focus-visible': {
    outline: `${focusRing.width}px solid currentColor`,
    outlineOffset: focusRing.offset,
  },
});

const AppTestingBanner: React.FC<AppTestingBannerProps> = ({ onLearnMore }) => {
  return (
    <Root>
      <Icon name="science" fill size={banner.iconSize} />
      <Text>
        <Title>{TITLE}</Title>
        <Subtitle>{SUBTITLE}</Subtitle>
      </Text>
      <LearnMore type="button" aria-label={LEARN_MORE_LABEL} onClick={onLearnMore}>
        {LEARN_MORE}
      </LearnMore>
    </Root>
  );
};

export default AppTestingBanner;
