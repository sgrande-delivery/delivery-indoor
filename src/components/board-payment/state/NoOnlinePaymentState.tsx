'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import RequestBillAction from '@/components/board/actions/RequestBillAction';
import { EmptyState, VisuallyHidden } from '@/components/ui';
import ConnectedWaiterCallButton from '@/components/waiter/ConnectedWaiterCallButton';
import { useBoardSession } from '@/providers/board-session';
import { boardPaymentCopy } from '../board-payment-copy';
import { boardPaymentMetrics } from '../board-payment-metrics';
import PaymentMethodList from '../options/PaymentMethodList';
import type { PaymentMethodOption, PaymentPlacement } from '../options/payment-methods';

export interface NoOnlinePaymentStateProps {
  placement: PaymentPlacement;
  /** As formas que a loja mandou e que não dá para usar: aparecem abaixo, desabilitadas. */
  unavailable: readonly PaymentMethodOption[];
}

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.settledGap,
});

const Actions = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.settledActionsGap,
  inlineSize: '100%',
});

/**
 * RF-07: sem forma pagável o app não oferece pagamento, e a saída é a mesa. Garçom e pedir a conta são as peças da
 * conta, ligadas ao mesmo estado dos outros botões; aqui não há mutação nem estado próprios.
 */
const NoOnlinePaymentState: React.FC<NoOnlinePaymentStateProps> = ({ placement, unavailable }) => {
  const session = useBoardSession();
  const labelId = React.useId();

  return (
    <Root>
      <EmptyState
        icon="payments"
        title={boardPaymentCopy.noOnlineTitle}
        description={boardPaymentCopy.noOnlineDescription}
        action={
          <Actions>
            <ConnectedWaiterCallButton fullWidth size="md" />
            {session.status === 'ready' && <RequestBillAction movement={session.movement} />}
          </Actions>
        }
      />
      {unavailable.length > 0 && (
        <>
          <VisuallyHidden id={labelId}>{boardPaymentCopy.sectionLabel}</VisuallyHidden>
          <PaymentMethodList
            methods={unavailable}
            placement={placement}
            labelledBy={labelId}
            selectedKey={null}
            onSelect={ignoreSelection}
          />
        </>
      )}
    </Root>
  );
};

function ignoreSelection(): void {
  return undefined;
}

export default NoOnlinePaymentState;
