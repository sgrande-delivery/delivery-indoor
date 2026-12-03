'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { chargeFailureCopy } from '@/providers/board-charge/charge-failure-copy';
import { typographyTokens } from '@/theme';
import { outcomeMetrics } from '../outcome/outcome-metrics';
import ChargeRefreshFailed from './ChargeRefreshFailed';
import StepFrame, { type StepLayout } from './StepFrame';
import SwitchMethodButton from './SwitchMethodButton';
import type { ChargeStep } from './charge-step';
import PixSpinner from '../pix/PixSpinner';

export interface ChargeResumingProps {
  step: ChargeStep;
  layout: StepLayout;
}

const SPINNER_SIZE = 40;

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

/**
 * A tentativa retomada do storage antes da primeira leitura: o registro só diz que a cobrança existe, e o Pix pode ter
 * sido pago, recusado ou expirado enquanto o aparelho estava fora. Com a leitura falhando, a linha de erro oferece
 * tentar de novo, e "trocar forma" continua valendo porque o registro guardou a prova de posse da cobrança.
 */
const ChargeResuming: React.FC<ChargeResumingProps> = ({ step, layout }) => {
  return (
    <StepFrame layout={layout} isCentered>
      <Content>
        <PixSpinner size={SPINNER_SIZE} />
        <div role="status">
          <Title>{chargeFailureCopy.resuming}</Title>
        </div>
        <ChargeRefreshFailed step={step} />
        <SwitchMethodButton step={step} />
      </Content>
    </StepFrame>
  );
};

export default ChargeResuming;
