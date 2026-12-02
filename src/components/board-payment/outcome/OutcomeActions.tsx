'use client';

import { styled } from '@mui/material/styles';
import { outcomeMetrics } from './outcome-metrics';

/** As ações de um desfecho, em coluna, na largura do cartão. */
const OutcomeActions = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  inlineSize: '100%',
  maxInlineSize: outcomeMetrics.tablet.cardMaxInlineSize,
  gap: outcomeMetrics.actionsGap,
  marginBlockStart: outcomeMetrics.actionsMarginBlockStart,
});

export default OutcomeActions;
