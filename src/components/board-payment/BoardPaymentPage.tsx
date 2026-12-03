'use client';

import React from 'react';
import Link from 'next/link';
import { styled } from '@mui/material/styles';
import RouteErrorState from '@/components/error/RouteErrorState';
import { IconButton } from '@/components/ui';
import ConnectedWaiterCallButton from '@/components/waiter/ConnectedWaiterCallButton';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import { formatCents } from '@/helpers/money';
import { useBoardCharge } from '@/providers/board-charge';
import { useBoardPayment } from '@/providers/board-payment';
import { BOARD_ROUTE } from '@/routes/app-routes';
import { typographyTokens } from '@/theme';
import BoardPaymentContent from './BoardPaymentContent';
import BoardPaymentFooter from './BoardPaymentFooter';
import { boardPaymentCopy } from './board-payment-copy';
import { boardPaymentMetrics } from './board-payment-metrics';
import PhoneCardStep from './card/PhoneCardStep';
import PhoneChargeStep from './steps/PhoneChargeStep';
import { usePaymentPlacement } from './use-payment-placement';
import { useBoardPaymentScreen } from './use-board-payment-screen';

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  blockSize: '100%',
});

const Header = styled('header')({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: boardPaymentMetrics.pageHeaderGap,
  paddingBlockStart: boardPaymentMetrics.pageHeaderPaddingBlockStart,
  paddingBlockEnd: boardPaymentMetrics.pageHeaderPaddingBlockEnd,
  paddingInline: boardPaymentMetrics.pagePaddingInline,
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
  ...typographyTokens.caption,
  margin: 0,
  marginBlockStart: boardPaymentMetrics.pageSubtitleMarginBlockStart,
  color: theme.vars.palette.surface.muted,
}));

const Body = styled('div')({
  flex: 1,
  minBlockSize: 0,
  overflowY: 'auto',
  scrollbarWidth: 'none',
  msOverflowStyle: 'none',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
  paddingBlockStart: boardPaymentMetrics.pagePaddingBlockStart,
  paddingBlockEnd: boardPaymentMetrics.pagePaddingBlockEnd,
  paddingInline: boardPaymentMetrics.pagePaddingInline,
});

const ErrorSlot = styled('div')({
  flex: 1,
  minBlockSize: 0,
});

const Footer = styled('footer')(({ theme }) => ({
  flexShrink: 0,
  paddingBlock: boardPaymentMetrics.pageFooterPaddingBlock,
  paddingInline: boardPaymentMetrics.pageFooterPaddingInline,
  backgroundColor: theme.vars.palette.surface.card,
  borderBlockStart: `1px solid ${theme.vars.palette.surface.line}`,
}));

/**
 * O pagamento no celular: página cheia em `/board/payment`, sem a navegação inferior (o rodapé é da página). No shell
 * de tablet ela fica escondida por CSS — o primeiro paint do tablet não pode piscar a forma do celular —, e o erro de
 * rota só é montado fora dele, porque o `RouteErrorState` abriria a sobreposição do tablet por cima da folha. O cabeçalho
 * com a seta fica acima do erro: a navegação inferior não existe nesta rota, e a seta é a saída para a conta. Com uma
 * cobrança em andamento a página inteira é o passo dela (`PhoneChargeStep`), e não o formulário.
 */
const BoardPaymentPage: React.FC = () => {
  const screen = useBoardPaymentScreen();
  const isOffline = useIsOffline();
  const { isPhone } = usePaymentPlacement();
  const { attempt } = useBoardCharge();
  const { step } = useBoardPayment();
  const isForm = screen.state === 'form';

  const remaining =
    screen.remaining !== null && (screen.state === 'form' || screen.state === 'no-online-payment')
      ? formatCents(screen.remaining)
      : null;

  if (attempt !== null) {
    return <PhoneChargeStep />;
  }

  if (step === 'card' && isPhone) {
    return <PhoneCardStep />;
  }

  return (
    <Root>
      <Header>
        <IconButton
          component={Link}
          href={BOARD_ROUTE}
          icon="arrow_back"
          variant="neutral"
          aria-label={boardPaymentCopy.backLabel}
        />
        <Heading>
          <Title>{boardPaymentCopy.title}</Title>
          {screen.boardNumber !== null && (
            <Subtitle>{boardPaymentCopy.subtitle(screen.boardNumber, remaining)}</Subtitle>
          )}
        </Heading>
      </Header>
      {screen.state === 'error' && isPhone ? (
        <ErrorSlot>
          <RouteErrorState
            error={screen.query.error}
            failureStreak={screen.query.failureStreak}
            onRetry={screen.query.retry}
            title={boardPaymentCopy.routeErrorTitle}
            description={boardPaymentCopy.routeErrorDescription}
            secondaryAction={<ConnectedWaiterCallButton fullWidth size="lg" />}
          />
        </ErrorSlot>
      ) : (
        <Body>
          <BoardPaymentContent placement="page" screen={screen} />
        </Body>
      )}
      {(isOffline || isForm) && (
        <Footer>
          <BoardPaymentFooter
            placement="page"
            options={isForm ? screen.options : undefined}
            methods={isForm ? screen.methods : undefined}
          />
        </Footer>
      )}
    </Root>
  );
};

export default BoardPaymentPage;
