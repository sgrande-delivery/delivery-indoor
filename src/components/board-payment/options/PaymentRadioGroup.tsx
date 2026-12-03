'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { paymentOptionMetrics } from '../board-payment-metrics';
import type { PaymentPlacement } from './payment-methods';
import { handleRadioGroupKeyDown } from './payment-radio';

export interface PaymentRadioGroupProps {
  placement: PaymentPlacement;
  labelledBy: string;
  children: React.ReactNode;
}

const Root = styled('div', {
  shouldForwardProp: prop => prop !== 'placement',
})<{ placement: PaymentPlacement }>(({ placement }) =>
  placement === 'page'
    ? { display: 'flex', flexDirection: 'column', gap: paymentOptionMetrics.listGap }
    : {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: paymentOptionMetrics.gridGap[placement],
      }
);

/**
 * Um `radiogroup` de cartões com as setas andando e selecionando, como o rádio nativo. O grupo não sabe qual filho está
 * marcado: move o foco para o vizinho que não está desabilitado e dispara o clique dele.
 */
const PaymentRadioGroup: React.FC<PaymentRadioGroupProps> = ({ placement, labelledBy, children }) => {
  return (
    <Root role="radiogroup" aria-labelledby={labelledBy} placement={placement} onKeyDown={handleRadioGroupKeyDown}>
      {children}
    </Root>
  );
};

export default PaymentRadioGroup;
