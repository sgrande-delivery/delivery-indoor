'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { paymentOptionMetrics } from '../board-payment-metrics';
import type { PaymentPlacement } from './payment-methods';

export interface PaymentRadioGroupProps {
  placement: PaymentPlacement;
  labelledBy: string;
  children: React.ReactNode;
}

const NEXT_KEYS = ['ArrowDown', 'ArrowRight'];
const PREVIOUS_KEYS = ['ArrowUp', 'ArrowLeft'];
const RADIO_SELECTOR = '[role="radio"]:not([aria-disabled="true"])';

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

function resolveTargetIndex(key: string, current: number, count: number): number | null {
  if (NEXT_KEYS.includes(key)) {
    return (current + 1) % count;
  }

  if (PREVIOUS_KEYS.includes(key)) {
    return (current - 1 + count) % count;
  }

  if (key === 'Home') {
    return 0;
  }

  if (key === 'End') {
    return count - 1;
  }

  return null;
}

/**
 * Um `radiogroup` de cartões com as setas andando e selecionando, como o rádio nativo. O grupo não sabe qual filho está
 * marcado: move o foco para o vizinho que não está desabilitado e dispara o clique dele.
 */
const PaymentRadioGroup: React.FC<PaymentRadioGroupProps> = ({ placement, labelledBy, children }) => {
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    const radios = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(RADIO_SELECTOR));
    const currentIndex = radios.findIndex(radio => radio === event.target);

    if (currentIndex === -1) {
      return;
    }

    const targetIndex = resolveTargetIndex(event.key, currentIndex, radios.length);

    if (targetIndex === null) {
      return;
    }

    event.preventDefault();
    radios[targetIndex].focus();
    radios[targetIndex].click();
  }

  return (
    <Root role="radiogroup" aria-labelledby={labelledBy} placement={placement} onKeyDown={handleKeyDown}>
      {children}
    </Root>
  );
};

export default PaymentRadioGroup;
