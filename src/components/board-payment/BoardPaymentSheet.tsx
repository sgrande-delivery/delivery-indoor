'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { styled } from '@mui/material/styles';
import { Sheet } from '@/components/ui';
import { formatCents } from '@/helpers/money';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import { BOARD_ROUTE } from '@/routes/app-routes';
import BoardPaymentContent from './BoardPaymentContent';
import BoardPaymentFooter from './BoardPaymentFooter';
import PaymentToastAnnouncer from './steps/PaymentToastAnnouncer';
import { boardPaymentCopy } from './board-payment-copy';
import { boardPaymentMetrics } from './board-payment-metrics';
import { useBoardPaymentScreen } from './use-board-payment-screen';

const Body = styled('div')({
  paddingBlock: boardPaymentMetrics.sheetPaddingBlock,
  paddingInline: boardPaymentMetrics.sheetPaddingInline,
});

/**
 * O pagamento no tablet em pé: a folha sobre a conta, que continua ao fundo. Fechar volta para `/board` sem empilhar histórico, sem
 * perder nada, porque a escolha mora no provider. Só é montada neste formato, porque é portal com foco preso.
 */
const BoardPaymentSheet: React.FC = () => {
  const router = useRouter();
  const screen = useBoardPaymentScreen();
  const isOffline = useIsOffline();
  const remaining =
    screen.remaining !== null && (screen.state === 'form' || screen.state === 'no-online-payment')
      ? formatCents(screen.remaining)
      : null;

  return (
    <Sheet
      open
      onClose={() => router.replace(BOARD_ROUTE)}
      header={{
        title: boardPaymentCopy.title,
        subtitle: screen.boardNumber === null ? undefined : boardPaymentCopy.subtitle(screen.boardNumber, remaining),
      }}
      footer={
        isOffline || screen.state === 'form' ? (
          <BoardPaymentFooter
            placement="sheet"
            options={screen.state === 'form' ? screen.options : undefined}
            methods={screen.state === 'form' ? screen.methods : undefined}
          />
        ) : undefined
      }
    >
      <Body>
        <BoardPaymentContent placement="sheet" screen={screen} />
        <PaymentToastAnnouncer />
      </Body>
    </Sheet>
  );
};

export default BoardPaymentSheet;
