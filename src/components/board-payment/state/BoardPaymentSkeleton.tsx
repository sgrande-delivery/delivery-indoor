'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Skeleton } from '@/components/ui';
import { boardPaymentMetrics, paymentOptionMetrics } from '../board-payment-metrics';
import type { PaymentPlacement } from '../options/payment-methods';

export interface BoardPaymentSkeletonProps {
  placement: PaymentPlacement;
}

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.sectionGap,
});

const List = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: paymentOptionMetrics.listGap,
});

const Grid = styled('div', {
  shouldForwardProp: prop => prop !== 'placement',
})<{ placement: Exclude<PaymentPlacement, 'page'> }>(({ placement }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: paymentOptionMetrics.gridGap[placement],
}));

const ROWS = Array.from({ length: boardPaymentMetrics.skeletonRows }, (_, index) => index);
const TILES = [0, 1, 2, 3];

/** Na forma do formulário: o rótulo, as formas do formato (três linhas no celular, a grade no tablet) e a nota. */
const BoardPaymentSkeleton: React.FC<BoardPaymentSkeletonProps> = ({ placement }) => {
  const metrics = paymentOptionMetrics[placement];

  return (
    <Root aria-busy="true">
      <Skeleton width={boardPaymentMetrics.skeletonLabelWidth} height={boardPaymentMetrics.skeletonLabelHeight} />
      {placement === 'page' ? (
        <List>
          {ROWS.map(row => (
            <Skeleton key={row} width="100%" height={metrics.minBlockSize} radius={metrics.radius} />
          ))}
        </List>
      ) : (
        <Grid placement={placement}>
          {TILES.map(tile => (
            <Skeleton key={tile} width="100%" height={metrics.minBlockSize} radius={metrics.radius} />
          ))}
        </Grid>
      )}
      <Skeleton width="100%" height={boardPaymentMetrics.skeletonNoteHeight} />
    </Root>
  );
};

export default BoardPaymentSkeleton;
