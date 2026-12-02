'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Icon, Skeleton } from '@/components/ui';
import { formatCents } from '@/helpers/money';
import { useBoardPaymentOptions } from '@/hooks/use-board-payment-options';
import { remainingCents } from '@/services/board-payment-options';
import { fontWeights, pxToRem } from '@/theme';
import { outcomeCopy } from './outcome-copy';
import { outcomeMetrics } from './outcome-metrics';

export interface RemainingValueProps {
  movementId: string;
}

const Settled = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: outcomeMetrics.card.settledGap,
  fontSize: pxToRem(outcomeMetrics.card.remainingFontSize),
  fontWeight: fontWeights.extraBold,
  color: theme.vars.palette.toneOnCard.success,
}));

/**
 * O que ainda falta pagar, da releitura de `payment-options` depois do `paid`: a linha de pagamento nasce na mesma
 * transação da confirmação, então a leitura nova já a enxerga. Enquanto ela chega a linha é skeleton, e só o saldo zerado
 * diz "conta quitada" (RN-02).
 */
const RemainingValue: React.FC<RemainingValueProps> = ({ movementId }) => {
  const query = useBoardPaymentOptions(movementId);

  if (query.isFetching || (query.data === undefined && !query.isError)) {
    return <Skeleton width={outcomeMetrics.card.skeletonWidth} height={outcomeMetrics.card.skeletonHeight} />;
  }

  if (query.data === undefined) {
    return <span>{outcomeCopy.remainingUnknown}</span>;
  }

  const remaining = remainingCents(query.data);

  if (remaining === 0) {
    return (
      <Settled>
        <Icon name="check_circle" fill size={outcomeMetrics.card.remainingIconSize} />
        {outcomeCopy.settled(formatCents(0))}
      </Settled>
    );
  }

  return <span>{formatCents(remaining)}</span>;
};

export default RemainingValue;
