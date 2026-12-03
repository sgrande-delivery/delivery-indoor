'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Icon, Skeleton } from '@/components/ui';
import type { IconName } from '@/components/ui';
import { fontFamilies, fontWeights, pxToRem, typographyTokens } from '@/theme';
import type { StepLayout } from '../steps/StepFrame';
import { outcomeMetrics } from './outcome-metrics';

export type OutcomeTone = 'success' | 'danger' | 'warn';

export interface OutcomeHeadingProps {
  layout: StepLayout;
  tone: OutcomeTone;
  icon: IconName;
  /** `null` enquanto o texto ainda chega (o motivo da recusa): vira skeleton, e nunca a frase errada por um instante. */
  title: string | null;
  text: string | null;
}

interface SealProps {
  tone: OutcomeTone;
  sealSize: number;
}

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: outcomeMetrics.phone.gap,
  textAlign: 'center',
});

const Seal = styled('span', {
  shouldForwardProp: prop => prop !== 'tone' && prop !== 'sealSize',
})<SealProps>(({ theme, tone, sealSize }) => {
  const skin =
    tone === 'success'
      ? theme.vars.palette.toneOnCard.paidTile
      : tone === 'danger'
        ? theme.vars.palette.toneOnCard.expiredPill
        : {
            backgroundColor: theme.vars.palette.toneOnCard.badge.open.background,
            color: theme.vars.palette.toneOnCard.badge.open.text,
          };

  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    inlineSize: sealSize,
    blockSize: sealSize,
    borderRadius: '50%',
    backgroundColor: skin.backgroundColor,
    color: skin.color,
  };
});

const Texts = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: outcomeMetrics.headingGap,
});

const Title = styled('h1', {
  shouldForwardProp: prop => prop !== 'titleSize',
})<{ titleSize: number }>(({ theme, titleSize }) => ({
  ...typographyTokens.h1,
  margin: 0,
  fontSize: pxToRem(titleSize),
  fontWeight: fontWeights.extraBold,
  lineHeight: 1.1,
  color: theme.vars.palette.surface.ink,
}));

const Text = styled('p', {
  shouldForwardProp: prop => prop !== 'textSize' && prop !== 'maxSize',
})<{ textSize: number; maxSize: number }>(({ theme, textSize, maxSize }) => ({
  margin: 0,
  maxInlineSize: maxSize,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(textSize),
  lineHeight: outcomeMetrics.tablet.textLineHeight,
  color: theme.vars.palette.surface.muted,
  textWrap: 'pretty',
}));

/** O selo, o título e a frase dos desfechos: a mesma peça para confirmação, recusa e expiração. */
const OutcomeHeading: React.FC<OutcomeHeadingProps> = ({ layout, tone, icon, title, text }) => {
  const isPhone = layout === 'phone';
  const seal = isPhone ? outcomeMetrics.seal.phone : outcomeMetrics.seal.tablet;
  const titleSize =
    isPhone || layout === 'panel' ? outcomeMetrics.phone.titleFontSize : outcomeMetrics.tablet.titleFontSize;

  return (
    <Root>
      <Seal tone={tone} sealSize={seal.size}>
        <Icon name={icon} fill size={seal.iconSize} />
      </Seal>
      <Texts>
        <Title titleSize={titleSize}>
          {title ?? (
            <Skeleton
              width={outcomeMetrics.heading.skeletonTitleWidth}
              height={outcomeMetrics.heading.skeletonTitleHeight}
            />
          )}
        </Title>
        <Text
          textSize={isPhone ? outcomeMetrics.phone.textFontSize : outcomeMetrics.tablet.textFontSize}
          maxSize={isPhone ? outcomeMetrics.phone.textMaxInlineSize : outcomeMetrics.tablet.textMaxInlineSize}
        >
          {text ?? (
            <Skeleton
              width={outcomeMetrics.heading.skeletonTextWidth}
              height={outcomeMetrics.heading.skeletonTextHeight}
            />
          )}
        </Text>
      </Texts>
    </Root>
  );
};

export default OutcomeHeading;
