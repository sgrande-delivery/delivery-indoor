'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { formatCents } from '@/helpers/money';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { fontFamilies, fontWeights, pxToRem } from '@/theme';
import { amountCopy, formatResolved } from './amount-copy';
import { amountMetrics } from './amount-metrics';
import { useResolvedAmount } from './use-resolved-amount';

export interface PaymentAmountSummaryProps {
  options: BoardPaymentOptions;
}

const Root = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: amountMetrics.summaryGap,
  paddingBlock: amountMetrics.summaryPaddingBlock,
  paddingInline: amountMetrics.summaryPaddingInline,
  borderRadius: amountMetrics.summaryRadius,
  backgroundColor: theme.vars.palette.surface.field,
}));

const Line = styled('div', {
  shouldForwardProp: prop => prop !== 'isTotal',
})<{ isTotal?: boolean }>(({ theme, isTotal = false }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  gap: amountMetrics.summaryGap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(isTotal ? amountMetrics.summaryTotalFontSize : amountMetrics.summaryFontSize),
  fontWeight: isTotal ? fontWeights.extraBold : fontWeights.regular,
  color: isTotal ? theme.vars.palette.surface.ink : theme.vars.palette.surface.muted,
}));

const Amount = styled('span')(({ theme }) => ({
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
  fontVariantNumeric: 'tabular-nums',
}));

const TotalAmount = styled(Amount)({
  fontWeight: fontWeights.extraBold,
});

const Rule = styled('div')(({ theme }) => ({
  blockSize: 1,
  backgroundColor: theme.vars.palette.surface.line,
}));

/** O resumo do tablet em pé: total, já pago e o que vai ser pago agora. Tudo vem de `payment-options`; sem valor, "—". */
const PaymentAmountSummary: React.FC<PaymentAmountSummaryProps> = ({ options }) => {
  const { resolved } = useResolvedAmount(options);

  return (
    <Root>
      <Line>
        <span>{amountCopy.summaryTotal}</span>
        <Amount>{formatCents(options.amount_due)}</Amount>
      </Line>
      {options.amount_paid > 0 && (
        <Line>
          <span>{amountCopy.summaryPaid}</span>
          <Amount>{`− ${formatCents(options.amount_paid)}`}</Amount>
        </Line>
      )}
      <Rule />
      <Line isTotal>
        <span>{amountCopy.summaryPay}</span>
        <TotalAmount>{formatResolved(resolved)}</TotalAmount>
      </Line>
    </Root>
  );
};

export default PaymentAmountSummary;
