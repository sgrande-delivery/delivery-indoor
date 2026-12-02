'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { elevations, fontFamilies, fontWeights, pxToRem } from '@/theme';
import ChargeRefreshFailed from '../steps/ChargeRefreshFailed';
import StepFrame from '../steps/StepFrame';
import SwitchMethodButton from '../steps/SwitchMethodButton';
import type { ChargeStep } from '../steps/charge-step';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';
import PixCopyButton from './PixCopyButton';
import PixExpiryPill from './PixExpiryPill';
import PixHowToPay from './PixHowToPay';
import PixQrCard from './PixQrCard';
import PixWaitingNote from './PixWaitingNote';
import type { BoardChargePix } from '@/types/board-payment';

export interface PixWaitingProps {
  step: ChargeStep;
  pix: BoardChargePix;
}

const AmountCard = styled('section')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  flexShrink: 0,
  textAlign: 'center',
  paddingBlock: pixMetrics.phone.cardPaddingBlock,
  paddingInline: pixMetrics.phone.cardPaddingInline,
  borderRadius: pixMetrics.phone.cardRadius,
  backgroundColor: theme.vars.palette.surface.card,
  boxShadow: elevations.sm,
}));

const Label = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.phone.labelFontSize),
  color: theme.vars.palette.surface.muted,
}));

const Amount = styled('strong')(({ theme }) => ({
  marginBlockStart: pixMetrics.phone.amountMarginBlockStart,
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(pixMetrics.phone.amountFontSize),
  fontWeight: fontWeights.extraBold,
  lineHeight: pixMetrics.phone.amountLineHeight,
  color: theme.vars.palette.surface.ink,
}));

const PillSlot = styled('div')({
  marginBlockStart: pixMetrics.phone.pillMarginBlockStart,
});

const QrSlot = styled('div')({
  marginBlockStart: pixMetrics.phone.qrMarginBlockStart,
});

const Hint = styled('p')(({ theme }) => ({
  margin: 0,
  marginBlockStart: pixMetrics.phone.hintMarginBlockStart,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.phone.hintFontSize),
  lineHeight: 1.5,
  color: theme.vars.palette.surface.muted,
}));

/**
 * O Pix na página do celular: o copia e cola é o CTA fixo do rodapé (RF-09), e o QR fica no cartão do valor, para quem
 * quer pagar de outro aparelho.
 */
const PixWaitingPhone: React.FC<PixWaitingProps> = ({ step, pix }) => {
  const { charge } = step;

  return (
    <StepFrame
      layout="phone"
      footer={
        <>
          <PixCopyButton code={pix.copy_paste} label={pixCopy.copyCode} fullWidth />
          <SwitchMethodButton step={step} fullWidth />
        </>
      }
    >
      <AmountCard>
        <Label>{pixCopy.amountLabel}</Label>
        <Amount>{step.amountLabel}</Amount>
        <PillSlot>
          <PixExpiryPill expiresAt={charge?.expires_at ?? null} />
        </PillSlot>
        <QrSlot>
          <PixQrCard pix={pix} size="phone" label={pixCopy.qrAlt(step.amountLabel)} />
        </QrSlot>
        <Hint>{pixCopy.qrHint}</Hint>
      </AmountCard>
      <PixWaitingNote variant="card" />
      <ChargeRefreshFailed step={step} />
      <PixHowToPay steps={pixCopy.stepsPhone} variant="list" />
    </StepFrame>
  );
};

export default PixWaitingPhone;
