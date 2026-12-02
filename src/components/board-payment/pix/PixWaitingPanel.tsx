'use client';

import React, { useState } from 'react';
import { styled } from '@mui/material/styles';
import { fontFamilies, fontWeights, pxToRem } from '@/theme';
import ChargeRefreshFailed from '../steps/ChargeRefreshFailed';
import StepFrame from '../steps/StepFrame';
import SwitchMethodButton from '../steps/SwitchMethodButton';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';
import PixCopyButton from './PixCopyButton';
import PixCopyCode from './PixCopyCode';
import PixExpiryPill from './PixExpiryPill';
import PixQrCard from './PixQrCard';
import PixWaitingNote from './PixWaitingNote';
import type { PixWaitingProps } from './PixWaitingPhone';

const QrSlot = styled('div')({
  display: 'flex',
  justifyContent: 'center',
});

const Hint = styled('p')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.panel.noteFontSize),
  lineHeight: pixMetrics.panel.noteLineHeight,
  color: theme.vars.palette.surface.muted,
}));

const AmountRow = styled('div')({
  display: 'flex',
  alignItems: 'baseline',
  gap: pixMetrics.panel.amountGap,
});

const Amount = styled('strong')(({ theme }) => ({
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(pixMetrics.panel.amountFontSize),
  fontWeight: fontWeights.extraBold,
  color: theme.vars.palette.surface.ink,
}));

const Actions = styled('div')({
  display: 'flex',
  gap: pixMetrics.panel.actionsGap,
  '& > *': { flex: 1 },
});

/**
 * O Pix no painel de 540 do tablet deitado, sobre a conta. O canvas desenha duas colunas de 720; aqui é uma coluna só,
 * com o QR em cima, porque o primitivo do `Overlay` sem mídia vale mais que o artboard.
 */
const PixWaitingPanel: React.FC<PixWaitingProps> = ({ step, pix }) => {
  const [isCopyFailed, setIsCopyFailed] = useState(false);

  return (
    <StepFrame
      layout="panel"
      footer={
        <>
          {isCopyFailed && <PixCopyCode code={pix.copy_paste} />}
          <Actions>
            <PixCopyButton
              code={pix.copy_paste}
              label={pixCopy.copyCodeShort}
              variant="neutral"
              size="md"
              onCopyResult={isCopied => setIsCopyFailed(!isCopied)}
            />
            <SwitchMethodButton step={step} variant="neutral" label={pixCopy.switchMethodShort} />
          </Actions>
        </>
      }
    >
      <QrSlot>
        <PixQrCard pix={pix} size="panel" label={pixCopy.qrAlt(step.amountLabel)} />
      </QrSlot>
      <Hint>{pixCopy.panelHint}</Hint>
      <AmountRow>
        <Amount>{step.amountLabel}</Amount>
        <PixExpiryPill expiresAt={step.charge?.expires_at ?? null} />
      </AmountRow>
      <PixWaitingNote variant="field" />
      <ChargeRefreshFailed step={step} />
    </StepFrame>
  );
};

export default PixWaitingPanel;
