'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { IconButton } from '@/components/ui';
import { fontFamilies, pxToRem, typographyTokens } from '@/theme';
import { cardCopy } from '../card/card-copy';
import { pixCopy } from '../pix/pix-copy';
import { pixMetrics } from '../pix/pix-metrics';
import ChargeStepContent from './ChargeStepContent';
import { useChargeStep } from './charge-step';
import { useLeaveToBoard } from './use-leave-to-board';

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  blockSize: '100%',
});

const Header = styled('header')({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: pixMetrics.phone.headerGap,
  paddingBlockStart: pixMetrics.phone.headerPaddingBlockStart,
  paddingBlockEnd: pixMetrics.phone.headerPaddingBlockEnd,
  paddingInline: pixMetrics.phone.headerPaddingInline,
});

const Heading = styled('div')({
  flex: 1,
  minInlineSize: 0,
});

const Title = styled('h1')(({ theme }) => ({
  ...typographyTokens.h3,
  margin: 0,
  color: theme.vars.palette.surface.ink,
}));

const Subtitle = styled('p')(({ theme }) => ({
  margin: 0,
  marginBlockStart: 2,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.phone.labelFontSize),
  color: theme.vars.palette.surface.muted,
}));

/**
 * O lugar da espera no celular: a página de `/board/payment` troca o formulário por este passo. Fechar não cancela a
 * cobrança pendente, e quem fecha um desfecho encerra a tentativa.
 */
const PhoneChargeStep: React.FC = () => {
  const leaveToBoard = useLeaveToBoard();
  const step = useChargeStep();

  if (step === null) {
    return null;
  }

  const subtitle = pixCopy.storeLine(step.storeName, step.boardNumber);

  function handleClose(): void {
    leaveToBoard(() => step?.close());
  }

  return (
    <Root>
      <Header>
        <IconButton icon="close" variant="neutral" aria-label={pixCopy.closeLabel} onClick={handleClose} />
        <Heading>
          <Title>{step.attempt.channel === 'card' ? cardCopy.title : pixCopy.title}</Title>
          {subtitle !== '' && <Subtitle>{subtitle}</Subtitle>}
        </Heading>
      </Header>
      <ChargeStepContent step={step} layout="phone" />
    </Root>
  );
};

export default PhoneChargeStep;
