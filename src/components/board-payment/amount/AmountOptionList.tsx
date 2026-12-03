'use client';

import React from 'react';
import PaymentRadioGroup from '../options/PaymentRadioGroup';
import { resolveRadioTabIndex } from '../options/payment-radio';
import type { SplitMode } from './board-payment-amount';
import type { AmountRowView } from './amount-copy';
import AmountOptionItem from './AmountOptionItem';

export interface AmountOptionListProps {
  views: readonly AmountRowView[];
  selected: SplitMode;
  labelledBy: string;
  onSelect: (mode: SplitMode) => void;
}

/** O celular: três linhas num `radiogroup`, o mesmo do das formas de pagamento. */
const AmountOptionList: React.FC<AmountOptionListProps> = ({ views, selected, labelledBy, onSelect }) => {
  return (
    <PaymentRadioGroup placement="page" labelledBy={labelledBy}>
      {views.map((view, index) => (
        <AmountOptionItem
          key={view.mode}
          view={view}
          checked={view.mode === selected}
          tabIndex={resolveRadioTabIndex(view.mode === selected, true, index)}
          onSelect={() => onSelect(view.mode)}
        />
      ))}
    </PaymentRadioGroup>
  );
};

export default AmountOptionList;
