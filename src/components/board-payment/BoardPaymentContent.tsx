'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import InlineError from '@/components/error/InlineError';
import { resolveErrorCode } from '@/services/http-error-code';
import BoardPaymentForm from './BoardPaymentForm';
import { boardPaymentCopy } from './board-payment-copy';
import { boardPaymentMetrics } from './board-payment-metrics';
import { isPayable, type PaymentPlacement } from './options/payment-methods';
import BoardBillSettledState from './state/BoardBillSettledState';
import BoardPaymentSkeleton from './state/BoardPaymentSkeleton';
import NoOnlinePaymentState from './state/NoOnlinePaymentState';
import type { BoardPaymentScreen } from './use-board-payment-screen';

export interface BoardPaymentContentProps {
  placement: PaymentPlacement;
  screen: BoardPaymentScreen;
}

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.sectionGap,
});

function renderState({ placement, screen }: BoardPaymentContentProps): React.ReactNode {
  const { state, options, methods } = screen;

  if (state === 'paid') {
    return placement === 'column' ? null : <BoardBillSettledState kind="paid" showBillLink />;
  }

  if (state === 'nothing-due') {
    return <BoardBillSettledState kind="nothing-due" showBillLink={placement !== 'column'} />;
  }

  if (state === 'no-online-payment') {
    return <NoOnlinePaymentState placement={placement} unavailable={methods.filter(method => !isPayable(method))} />;
  }

  return options === undefined ? null : <BoardPaymentForm options={options} methods={methods} placement={placement} />;
}

/**
 * O que a tela desenha em cada estado. Na coluna do tablet deitado dois estados mudam: `paid` não desenha nada (quem
 * diz "conta paga" ali é o encerramento da conta) e `nothing-due` sai sem o link para a conta, que já é onde a coluna está.
 * O erro de rota do celular é da página, que o resolve antes de chegar aqui. Com o saldo na tela e a releitura falhando,
 * o valor continua visível e a falha vem escrita acima dele: a conta é concorrente e o número pode estar velho.
 */
const BoardPaymentContent: React.FC<BoardPaymentContentProps> = props => {
  const { placement, screen } = props;
  const { state, query } = screen;

  if (state === 'skeleton') {
    return <BoardPaymentSkeleton placement={placement} />;
  }

  if (state === 'error') {
    return (
      <InlineError
        message={boardPaymentCopy.withCode(boardPaymentCopy.loadFailed, resolveErrorCode(query.error))}
        onRetry={query.retry}
      />
    );
  }

  const body = renderState(props);

  if (body === null) {
    return null;
  }

  return (
    <Root>
      {query.isRefreshFailed && (
        <InlineError
          message={boardPaymentCopy.withCode(boardPaymentCopy.refreshFailed, resolveErrorCode(query.error))}
          onRetry={query.retry}
        />
      )}
      {body}
    </Root>
  );
};

export default BoardPaymentContent;
