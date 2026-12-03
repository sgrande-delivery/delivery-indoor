'use client';

import React from 'react';
import PaymentMethodItem from './PaymentMethodItem';
import PaymentRadioGroup from './PaymentRadioGroup';
import type { PaymentMethodKey } from '@/types/board-payment';
import type { PaymentMethodOption, PaymentPlacement } from './payment-methods';

export interface PaymentMethodListProps {
  methods: readonly PaymentMethodOption[];
  placement: PaymentPlacement;
  labelledBy: string;
  selectedKey: PaymentMethodKey | null;
  onSelect: (key: PaymentMethodKey) => void;
}

const PaymentMethodList: React.FC<PaymentMethodListProps> = ({
  methods,
  placement,
  labelledBy,
  selectedKey,
  onSelect,
}) => {
  return (
    <PaymentRadioGroup placement={placement} labelledBy={labelledBy}>
      {methods.map((method, index) => (
        <PaymentMethodItem
          key={method.key}
          method={method}
          placement={placement}
          index={index}
          isSelected={method.key === selectedKey}
          hasSelection={selectedKey !== null}
          onSelect={option => onSelect(option.key)}
        />
      ))}
    </PaymentRadioGroup>
  );
};

export default PaymentMethodList;
