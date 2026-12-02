'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import type { PixStepText } from './pix-copy';
import PixHowToPayStep, { type PixStepVariant } from './PixHowToPayStep';
import { pixMetrics } from './pix-metrics';

export interface PixHowToPayProps {
  steps: readonly PixStepText[];
  variant: PixStepVariant;
}

const List = styled('ol', {
  shouldForwardProp: prop => prop !== 'variant',
})<{ variant: PixStepVariant }>(({ variant }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: variant === 'badge' ? pixMetrics.fullscreen.stepsGap : pixMetrics.phone.stepsGap,
  listStyle: 'none',
  margin: 0,
  padding: variant === 'badge' ? 0 : pixMetrics.phone.stepsPadding,
  ...(variant === 'badge' && { inlineSize: pixMetrics.fullscreen.stepsInlineSize, maxInlineSize: '100%' }),
}));

/** Os três passos de quem paga: no celular, copia e cola; no tablet, ler o QR. */
const PixHowToPay: React.FC<PixHowToPayProps> = ({ steps, variant }) => {
  return (
    <List variant={variant}>
      {steps.map((step, index) => (
        <PixHowToPayStep key={step.before} index={index + 1} text={step} variant={variant} />
      ))}
    </List>
  );
};

export default PixHowToPay;
