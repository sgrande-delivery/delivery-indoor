'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { resolveRadioTabIndex, handleRadioGroupKeyDown } from '../options/payment-radio';
import type { SplitMode } from './board-payment-amount';
import type { AmountSegmentView } from './amount-copy';
import { amountMetrics } from './amount-metrics';
import AmountSegment from './AmountSegment';

export interface AmountSegmentsProps {
  views: readonly AmountSegmentView[];
  selected: SplitMode;
  labelledBy: string;
  onSelect: (mode: SplitMode) => void;
}

const Root = styled('div')({
  display: 'flex',
  gap: amountMetrics.segmentsGap,
});

/** O tablet em pé: três segmentos lado a lado num `radiogroup`. */
const AmountSegments: React.FC<AmountSegmentsProps> = ({ views, selected, labelledBy, onSelect }) => {
  return (
    <Root role="radiogroup" aria-labelledby={labelledBy} onKeyDown={handleRadioGroupKeyDown}>
      {views.map((view, index) => (
        <AmountSegment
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

export default AmountSegments;
