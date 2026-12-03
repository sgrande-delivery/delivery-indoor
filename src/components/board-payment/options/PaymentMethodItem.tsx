'use client';

import React from 'react';
import PaymentOptionCard from './PaymentOptionCard';
import { paymentMethodCopy, resolveUnavailableSupport } from './payment-method-copy';
import type { PaymentMethodOption, PaymentPlacement } from './payment-methods';
import { resolveRadioTabIndex } from './payment-radio';

export interface PaymentMethodItemProps {
  method: PaymentMethodOption;
  placement: PaymentPlacement;
  index: number;
  isSelected: boolean;
  hasSelection: boolean;
  onSelect: (method: PaymentMethodOption) => void;
}

const PaymentMethodItem: React.FC<PaymentMethodItemProps> = ({
  method,
  placement,
  index,
  isSelected,
  hasSelection,
  onSelect,
}) => {
  const copy = paymentMethodCopy[method.key];

  return (
    <PaymentOptionCard
      placement={placement}
      checked={isSelected}
      tabIndex={resolveRadioTabIndex(isSelected, hasSelection, index)}
      icon={copy.icon}
      title={copy.name[placement]}
      support={method.block === null ? copy.support[placement] : resolveUnavailableSupport(method.block)}
      disabled={method.block !== null}
      onSelect={() => onSelect(method)}
    />
  );
};

export default PaymentMethodItem;
