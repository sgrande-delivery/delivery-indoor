'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { IconButton } from '@/components/ui';
import { useRestaurant } from '@/hooks/use-restaurant';
import { useBoardPayment } from '@/providers/board-payment';
import { useBoardSession } from '@/providers/board-session';
import { fontFamilies, pxToRem, typographyTokens } from '@/theme';
import { pixCopy } from '../pix/pix-copy';
import { pixMetrics } from '../pix/pix-metrics';
import { cardCopy } from './card-copy';
import CardPaymentStep from './CardPaymentStep';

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

/** O passo do cartão no celular: a página de `/board/payment` troca o formulário por ele. Voltar fecha o passo, sem navegar. */
const PhoneCardStep: React.FC = () => {
  const { closeCardStep, isCardBusy } = useBoardPayment();
  const session = useBoardSession();
  const restaurant = useRestaurant();
  const subtitle = pixCopy.storeLine(
    restaurant.data?.name ?? null,
    session.status === 'ready' ? session.movement.board.number : null
  );

  return (
    <Root>
      <Header>
        <IconButton
          icon="arrow_back"
          variant="neutral"
          aria-label={cardCopy.closeLabel}
          disabled={isCardBusy}
          onClick={closeCardStep}
        />
        <Heading>
          <Title>{cardCopy.title}</Title>
          {subtitle !== '' && <Subtitle>{subtitle}</Subtitle>}
        </Heading>
      </Header>
      <CardPaymentStep layout="phone" />
    </Root>
  );
};

export default PhoneCardStep;
