'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Button, Icon } from '@/components/ui';
import { fontFamilies, pxToRem, typographyTokens } from '@/theme';
import ChargeRefreshFailed from '../steps/ChargeRefreshFailed';
import StepFrame, { type StepLayout } from '../steps/StepFrame';
import SwitchMethodButton from '../steps/SwitchMethodButton';
import type { ChargeStep } from '../steps/charge-step';
import { outcomeMetrics } from '../outcome/outcome-metrics';
import { pixCopy } from './pix-copy';
import PixSpinner from './PixSpinner';

export interface PixCodePendingProps {
  step: ChargeStep;
  layout: StepLayout;
  /** As leituras com teto acabaram sem o código: o texto muda e aparece "Tentar de novo". */
  isFailed: boolean;
}

const SPINNER_SIZE = 40;
const FAILED_ICON_SIZE = 40;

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

const Note = styled('p')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(outcomeMetrics.phone.textFontSize),
  lineHeight: outcomeMetrics.phone.textLineHeight,
  color: theme.vars.palette.surface.muted,
}));

const Failed = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  color: theme.vars.palette.error.main,
}));

const Actions = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: outcomeMetrics.actionsGap,
});

/**
 * O 201 pode chegar sem o código: ele vem com o `payment.charge_created`. Enquanto isso a tela diz que está gerando, e
 * depois das leituras com teto admite que não veio, com a saída de sempre.
 */
const PixCodePending: React.FC<PixCodePendingProps> = ({ step, layout, isFailed }) => {
  return (
    <StepFrame layout={layout} isCentered>
      <Content>
        {isFailed ? (
          <Failed>
            <Icon name="error" size={FAILED_ICON_SIZE} />
          </Failed>
        ) : (
          <PixSpinner size={SPINNER_SIZE} />
        )}
        <div role="status">
          <Title>{isFailed ? pixCopy.codeFailed : pixCopy.generating}</Title>
          {!isFailed && <Note>{pixCopy.generatingNote}</Note>}
        </div>
        <ChargeRefreshFailed step={step} />
        <Actions>
          {isFailed && (
            <Button size="lg" startIcon="refresh" onClick={step.retryCode}>
              {pixCopy.retry}
            </Button>
          )}
          <SwitchMethodButton step={step} />
        </Actions>
      </Content>
    </StepFrame>
  );
};

export default PixCodePending;
