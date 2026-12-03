'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { typographyTokens } from '@/theme';
import { outcomeMetrics } from '../outcome/outcome-metrics';
import PixSpinner from '../pix/PixSpinner';
import ChargeRefreshFailed from '../steps/ChargeRefreshFailed';
import StepFrame, { type StepLayout } from '../steps/StepFrame';
import SwitchMethodButton from '../steps/SwitchMethodButton';
import type { ChargeStep } from '../steps/charge-step';
import { cardMetrics } from './card-metrics';
import { cardCopy } from './card-copy';

export interface CardProcessingProps {
  step: ChargeStep;
  layout: StepLayout;
}

const Content = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: outcomeMetrics.phone.gap,
  textAlign: 'center',
});

const Title = styled('h1')(({ theme }) => ({
  ...typographyTokens.h2,
  margin: 0,
  color: theme.vars.palette.surface.ink,
}));

/** O cartão costuma voltar em segundos: sem contagem e sem QR, só a espera e a saída. */
const CardProcessing: React.FC<CardProcessingProps> = ({ step, layout }) => {
  return (
    <StepFrame layout={layout} isCentered>
      <Content>
        <PixSpinner size={cardMetrics.spinnerSize} />
        <div role="status">
          <Title>{cardCopy.processing}</Title>
        </div>
        <ChargeRefreshFailed step={step} />
        <SwitchMethodButton step={step} />
      </Content>
    </StepFrame>
  );
};

export default CardProcessing;
