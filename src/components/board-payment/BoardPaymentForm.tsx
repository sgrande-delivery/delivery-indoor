'use client';

import React, { useEffect } from 'react';
import { styled } from '@mui/material/styles';
import { useBoardPayment } from '@/providers/board-payment';
import type { BoardPaymentOptions } from '@/types/board-payment';
import AmountChoiceSection from './amount/AmountChoiceSection';
import PaymentAmountSummary from './amount/PaymentAmountSummary';
import { boardPaymentMetrics } from './board-payment-metrics';
import PaymentMethodSection from './options/PaymentMethodSection';
import { resolveSelectedMethod, type PaymentMethodOption, type PaymentPlacement } from './options/payment-methods';
import PaymentInProgressNotice from './state/PaymentInProgressNotice';

export interface BoardPaymentFormProps {
  options: BoardPaymentOptions;
  methods: readonly PaymentMethodOption[];
  placement: PaymentPlacement;
}

const Root = styled('div', {
  shouldForwardProp: prop => prop !== 'placement',
})<{ placement: PaymentPlacement }>(({ placement }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.formGap[placement],
}));

/** O corpo comum dos três lugares: o que cada lugar acrescenta é só moldura, cabeçalho e rodapé. */
const BoardPaymentForm: React.FC<BoardPaymentFormProps> = ({ options, methods, placement }) => {
  const { method: preferred, selectMethod } = useBoardPayment();
  const selectedKey = resolveSelectedMethod(preferred, methods);

  // grava a forma efetiva: a escolha que deixou de ser pagável cai na primeira pagável e fica lá, sem voltar sozinha
  useEffect(() => {
    if (selectedKey !== null && preferred !== selectedKey) {
      selectMethod(selectedKey);
    }
  }, [preferred, selectedKey, selectMethod]);

  return (
    <Root placement={placement}>
      {options.amount_pending > 0 && <PaymentInProgressNotice pending={options.amount_pending} />}
      <AmountChoiceSection options={options} placement={placement} />
      <PaymentMethodSection methods={methods} placement={placement} selectedKey={selectedKey} onSelect={selectMethod} />
      {placement === 'sheet' && <PaymentAmountSummary options={options} />}
    </Root>
  );
};

export default BoardPaymentForm;
