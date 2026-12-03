'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { resolveRadioTabIndex, handleRadioGroupKeyDown } from '../options/payment-radio';
import type { SplitMode } from './board-payment-amount';
import type { AmountTrackItemView } from './amount-copy';
import { amountMetrics } from './amount-metrics';
import AmountSegmentedItem from './AmountSegmentedItem';

export interface AmountSegmentedControlProps {
  views: readonly AmountTrackItemView[];
  selected: SplitMode;
  labelledBy: string;
  onSelect: (mode: SplitMode) => void;
}

const Root = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: amountMetrics.trackGap,
  padding: amountMetrics.trackPadding,
  borderRadius: amountMetrics.trackRadius,
  backgroundColor: theme.vars.palette.surface.field,
}));

/** O tablet deitado: a trilha `field` com os três itens num `radiogroup`. */
const AmountSegmentedControl: React.FC<AmountSegmentedControlProps> = ({ views, selected, labelledBy, onSelect }) => {
  return (
    <Root role="radiogroup" aria-labelledby={labelledBy} onKeyDown={handleRadioGroupKeyDown}>
      {views.map((view, index) => (
        <AmountSegmentedItem
          key={view.mode}
          view={view}
          checked={view.mode === selected}
          tabIndex={resolveRadioTabIndex(view.mode === selected, true, index)}
          onSelect={() => onSelect(view.mode)}
        />
      ))}
    </Root>
  );
};

export default AmountSegmentedControl;
