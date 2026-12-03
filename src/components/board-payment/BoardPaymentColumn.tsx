'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { boardMetrics } from '@/components/board/board-metrics';
import { useBoardCharge } from '@/providers/board-charge';
import { useBoardPayment } from '@/providers/board-payment';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import BoardPaymentContent from './BoardPaymentContent';
import BoardPaymentFooter from './BoardPaymentFooter';
import PendingChargeNotice from './steps/PendingChargeNotice';
import { boardPaymentMetrics } from './board-payment-metrics';
import { useBoardPaymentScreen } from './use-board-payment-screen';
import { usePaymentPlacement } from './use-payment-placement';

const Card = styled('section')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  flexShrink: 0,
  gap: boardPaymentMetrics.columnGap,
  padding: boardMetrics.cardPadding,
  borderRadius: boardMetrics.cardRadius,
  boxShadow: boardMetrics.cardShadow,
  backgroundColor: theme.vars.palette.surface.card,
}));

const FooterSlot = styled('div')({
  marginBlockStart: boardPaymentMetrics.columnFooterMarginBlockStart,
});

const ColumnCard: React.FC = () => {
  const screen = useBoardPaymentScreen();
  const isOffline = useIsOffline();
  const { attempt } = useBoardCharge();
  const { step } = useBoardPayment();

  // quem diz "conta paga" em paisagem é o encerramento da conta, que troca a coluna quando a movimentação relida o traz
  if (screen.state === 'paid') {
    return null;
  }

  return (
    <Card>
      {attempt === null ? <BoardPaymentContent placement="column" screen={screen} /> : <PendingChargeNotice />}
      {attempt === null && step === 'form' && (isOffline || screen.state === 'form') && (
        <FooterSlot>
          <BoardPaymentFooter
            placement="column"
            options={screen.state === 'form' ? screen.options : undefined}
            methods={screen.state === 'form' ? screen.methods : undefined}
          />
        </FooterSlot>
      )}
    </Card>
  );
};

/**
 * O pagamento no tablet deitado: o lugar `payment` da coluna da conta, sem cabeçalho (o card de destaque já mostra o que
 * falta pagar). Ele está sempre no DOM da conta, escondido nos outros formatos, então a leitura só começa quando a
 * coluna é a que aparece: o celular não lê `payment-options` toda vez que abre a conta.
 */
const BoardPaymentColumn: React.FC = () => {
  const { isColumn } = usePaymentPlacement();

  return isColumn ? <ColumnCard /> : null;
};

export default BoardPaymentColumn;
