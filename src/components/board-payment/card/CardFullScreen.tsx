'use client';

import React from 'react';
import Modal from '@mui/material/Modal';
import { styled } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { IconButton } from '@/components/ui';
import PanelTransition from '@/components/ui/PanelTransition';
import { SheetBackdrop } from '@/components/ui/Sheet';
import { REDUCED_MOTION_QUERY } from '@/helpers/reduced-motion';
import { useBoardPayment } from '@/providers/board-payment';
import { useBoardSession } from '@/providers/board-session';
import { dialogMetrics, typographyTokens } from '@/theme';
import { pixMetrics } from '../pix/pix-metrics';
import PaymentToastAnnouncer from '../steps/PaymentToastAnnouncer';
import { cardCopy } from './card-copy';
import CardPaymentStep from './CardPaymentStep';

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

const Title = styled('h1')(({ theme }) => ({
  ...typographyTokens.h3,
  margin: 0,
  color: theme.vars.palette.surface.ink,
}));

const Eyebrow = styled('span')(({ theme }) => ({
  ...typographyTokens.label,
  display: 'block',
  color: theme.vars.palette.surface.muted,
}));

/** O passo do cartão no tablet em pé: tela cheia sobre o `Modal`, no molde da espera. Fechar volta à folha de valor e forma. */
const CardFullScreen: React.FC = () => {
  const { closeCardStep, isCardBusy } = useBoardPayment();
  const session = useBoardSession();
  const isReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const close = isCardBusy ? undefined : closeCardStep;
  const boardNumber = session.status === 'ready' ? session.movement.board.number : null;

  return (
    <Root
      open
      onClose={close}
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
        <Panel role="dialog" aria-modal="true" aria-label={cardCopy.title}>
          <Header>
            <IconButton
              icon="close"
              variant="neutral"
              aria-label={cardCopy.closeLabel}
              disabled={isCardBusy}
              onClick={closeCardStep}
            />
            <Heading>
              <Eyebrow>{cardCopy.fullscreenEyebrow(boardNumber)}</Eyebrow>
              <Title>{cardCopy.title}</Title>
            </Heading>
          </Header>
          <CardPaymentStep layout="fullscreen" />
          <PaymentToastAnnouncer />
        </Panel>
      </PanelTransition>
    </Root>
  );
};

export default CardFullScreen;
