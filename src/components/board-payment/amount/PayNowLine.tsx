'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { fontFamilies, fontWeights, pxToRem } from '@/theme';
import { boardPaymentMetrics } from '../board-payment-metrics';
import { amountCopy, formatResolved } from './amount-copy';
import { amountMetrics } from './amount-metrics';
import { useResolvedAmount } from './use-resolved-amount';

export interface PayNowLineProps {
  options: BoardPaymentOptions;
}

const PayNow = styled('div')(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: boardPaymentMetrics.pageFooterGap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(amountMetrics.payNowFontSize),
  color: theme.vars.palette.surface.muted,
}));

const PayNowValue = styled('b')(({ theme }) => ({
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(amountMetrics.payNowValueFontSize),
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
}));

/** "Você paga agora": o valor resolvido, ou "—" quando a escolha ainda não vale. */
const PayNowLine: React.FC<PayNowLineProps> = ({ options }) => {
  const { resolved } = useResolvedAmount(options);

  return (
    <PayNow>
      <span>{amountCopy.payNow}</span>
      <PayNowValue>{formatResolved(resolved)}</PayNowValue>
    </PayNow>
  );
};

export default PayNowLine;
