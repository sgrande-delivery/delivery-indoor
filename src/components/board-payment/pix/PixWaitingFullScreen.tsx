'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { elevations, fontFamilies, fontWeights, pxToRem, typographyTokens } from '@/theme';
import ChargeRefreshFailed from '../steps/ChargeRefreshFailed';
import StepFrame from '../steps/StepFrame';
import SwitchMethodButton from '../steps/SwitchMethodButton';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';
import PixCopyButton from './PixCopyButton';
import PixHowToPay from './PixHowToPay';
import PixQrCard from './PixQrCard';
import PixWaitingNote from './PixWaitingNote';
import type { PixWaitingProps } from './PixWaitingPhone';

const Heading = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: pixMetrics.fullscreen.headingGap,
});

const Title = styled('h1')(({ theme }) => ({
  ...typographyTokens.h1,
  margin: 0,
  fontSize: pxToRem(pixMetrics.fullscreen.titleFontSize),
  lineHeight: pixMetrics.fullscreen.titleLineHeight,
  color: theme.vars.palette.surface.ink,
}));

const Amount = styled('strong')(({ theme }) => ({
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(pixMetrics.fullscreen.amountFontSize),
  fontWeight: fontWeights.extraBold,
  lineHeight: pixMetrics.fullscreen.amountLineHeight,
  color: theme.vars.palette.surface.ink,
}));

const QrShadow = styled('div')({
  display: 'flex',
  boxShadow: elevations.lg,
  borderRadius: pixMetrics.qr.fullscreen.radius,
});

const Note = styled('p')(({ theme }) => ({
  margin: 0,
  maxInlineSize: pixMetrics.fullscreen.noteMaxInlineSize,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.fullscreen.noteFontSize),
  lineHeight: pixMetrics.fullscreen.noteLineHeight,
  color: theme.vars.palette.surface.muted,
  textWrap: 'pretty',
}));

/** O Pix na tela cheia do tablet em pé: o QR de 420 é o que a pessoa lê com o celular dela. */
const PixWaitingFullScreen: React.FC<PixWaitingProps> = ({ step, pix }) => {
  return (
    <StepFrame
      layout="fullscreen"
      footer={
        <>
          <PixCopyButton code={pix.copy_paste} label={pixCopy.copyCodeInstead} variant="neutral" />
          <SwitchMethodButton step={step} />
        </>
      }
    >
      <Heading>
        <Title>{pixCopy.aimCamera}</Title>
        <Amount>{step.amountLabel}</Amount>
      </Heading>
      <QrShadow>
        <PixQrCard pix={pix} size="fullscreen" label={pixCopy.qrAlt(step.amountLabel)} />
      </QrShadow>
      <PixHowToPay steps={pixCopy.stepsTablet} variant="badge" />
      <PixWaitingNote variant="pill" />
      <ChargeRefreshFailed step={step} />
      <Note>{pixCopy.waitingTablet}</Note>
    </StepFrame>
  );
};

export default PixWaitingFullScreen;
