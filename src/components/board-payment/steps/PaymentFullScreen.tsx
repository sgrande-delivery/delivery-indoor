'use client';

import React from 'react';
import Modal from '@mui/material/Modal';
import { styled } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { IconButton } from '@/components/ui';
import PanelTransition from '@/components/ui/PanelTransition';
import { SheetBackdrop } from '@/components/ui/Sheet';
import { formatClockTime } from '@/helpers/clock-time';
import { REDUCED_MOTION_QUERY } from '@/helpers/reduced-motion';
import { dialogMetrics, fontFamilies, pxToRem, typographyTokens } from '@/theme';
import { cardCopy } from '../card/card-copy';
import PixExpiryPill from '../pix/PixExpiryPill';
import { pixCopy } from '../pix/pix-copy';
import { pixMetrics } from '../pix/pix-metrics';
import ChargeStepContent from './ChargeStepContent';
import PaymentToastAnnouncer from './PaymentToastAnnouncer';
import { useChargeStep } from './charge-step';
import { useLeaveToBoard } from './use-leave-to-board';

const Root = styled(Modal)({
  display: 'flex',
});

const Panel = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  inlineSize: '100%',
  blockSize: '100%',
  backgroundColor: theme.vars.palette.surface.page,
  outline: 'none',
}));

const Header = styled('header')({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: pixMetrics.fullscreen.headerGap,
  paddingBlockStart: pixMetrics.fullscreen.headerPaddingBlockStart,
  paddingInline: pixMetrics.fullscreen.headerPaddingInline,
});

const Heading = styled('div')({
  flex: 1,
  minInlineSize: 0,
});

const Eyebrow = styled('span')(({ theme }) => ({
  ...typographyTokens.label,
  display: 'block',
  color: theme.vars.palette.surface.muted,
}));

const GeneratedAt = styled('span')(({ theme }) => ({
  display: 'block',
  marginBlockStart: 2,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.fullscreen.eyebrowSubFontSize),
  color: theme.vars.palette.surface.muted,
}));

/**
 * O lugar da espera no tablet em pé: tela cheia, sem a barra superior, porque o QR de 420 e a confirmação não cabem na
 * folha de 480 (RF-10a). É componente da mesa sobre o `Modal`, no molde do `PersonNamePanel`: foco preso, `aria-modal` e
 * nome acessível. Fechar volta para a conta sem cancelar a cobrança pendente.
 */
const PaymentFullScreen: React.FC = () => {
  const leaveToBoard = useLeaveToBoard();
  const step = useChargeStep();
  const isReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);

  if (step === null) {
    return null;
  }

  const isCard = step.attempt.channel === 'card';
  const hasHeader = step.phase !== 'confirmed';

  function handleClose(): void {
    leaveToBoard(() => step?.close());
  }

  return (
    <Root
      open
      onClose={handleClose}
      slots={{ backdrop: SheetBackdrop }}
      slotProps={{
        backdrop: {
          transitionDuration: isReducedMotion
            ? 0
            : { enter: dialogMetrics.enterDurationMs, exit: dialogMetrics.exitDurationMs },
        },
      }}
    >
      <PanelTransition in reducedMotion={isReducedMotion}>
        <Panel role="dialog" aria-modal="true" aria-label={isCard ? cardCopy.title : pixCopy.title}>
          {hasHeader && (
            <Header>
              <IconButton icon="close" variant="neutral" aria-label={pixCopy.closeLabel} onClick={handleClose} />
              <Heading>
                <Eyebrow>
                  {isCard ? cardCopy.fullscreenEyebrow(step.boardNumber) : pixCopy.fullscreenEyebrow(step.boardNumber)}
                </Eyebrow>
                {!isCard && <GeneratedAt>{pixCopy.generatedAt(formatClockTime(step.attempt.createdAt))}</GeneratedAt>}
              </Heading>
              {step.phase === 'waiting' && (
                <PixExpiryPill expiresAt={step.charge?.expires_at ?? null} tone="outline" hasLabel={false} />
              )}
            </Header>
          )}
          <ChargeStepContent step={step} layout="fullscreen" />
          <PaymentToastAnnouncer />
        </Panel>
      </PanelTransition>
    </Root>
  );
};

export default PaymentFullScreen;
