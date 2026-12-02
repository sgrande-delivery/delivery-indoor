'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { fontFamilies, fontWeights, pxToRem } from '@/theme';
import type { PixStepText } from './pix-copy';
import { pixMetrics } from './pix-metrics';

export type PixStepVariant = 'list' | 'badge';

export interface PixHowToPayStepProps {
  index: number;
  text: PixStepText;
  variant: PixStepVariant;
}

const Root = styled('li', {
  shouldForwardProp: prop => prop !== 'variant',
})<{ variant: PixStepVariant }>(({ theme, variant }) => ({
  display: 'flex',
  alignItems: variant === 'badge' ? 'center' : 'flex-start',
  gap: variant === 'badge' ? pixMetrics.fullscreen.stepsGap : pixMetrics.step.numberGap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(variant === 'badge' ? pixMetrics.fullscreen.stepFontSize : pixMetrics.step.fontSize),
  lineHeight: pixMetrics.step.lineHeight,
  color: theme.vars.palette.surface.ink,
}));

const Number = styled('b', {
  shouldForwardProp: prop => prop !== 'variant',
})<{ variant: PixStepVariant }>(({ theme, variant }) => ({
  flexShrink: 0,
  fontWeight: fontWeights.extraBold,
  ...(variant === 'badge'
    ? {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        inlineSize: pixMetrics.fullscreen.stepBadgeSize,
        blockSize: pixMetrics.fullscreen.stepBadgeSize,
        borderRadius: '50%',
        fontSize: pxToRem(pixMetrics.fullscreen.stepBadgeFontSize),
        backgroundColor: theme.vars.palette.brand.soft,
        color: theme.vars.palette.brand.onSoft,
      }
    : {
        inlineSize: pixMetrics.step.numberSize,
        color: theme.vars.palette.brand.text,
      }),
}));

const PixHowToPayStep: React.FC<PixHowToPayStepProps> = ({ index, text, variant }) => {
  return (
    <Root variant={variant}>
      <Number variant={variant}>{index}</Number>
      <span>
        {text.before}
        {text.strong !== undefined && <b>{text.strong}</b>}
        {text.after}
      </span>
    </Root>
  );
};

export default PixHowToPayStep;
