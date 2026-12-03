'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Icon } from '@/components/ui';
import { formatCents } from '@/helpers/money';
import { fontFamilies, pxToRem, radii } from '@/theme';
import type { Cents } from '@/types/board-payment';
import { boardPaymentCopy } from '../board-payment-copy';
import { boardPaymentMetrics } from '../board-payment-metrics';

export interface PaymentInProgressNoticeProps {
  pending: Cents;
}

const Root = styled('p')(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: boardPaymentMetrics.noticeGap,
  margin: 0,
  paddingBlock: boardPaymentMetrics.noticePaddingBlock,
  paddingInline: boardPaymentMetrics.noticePaddingInline,
  borderRadius: radii.md,
  backgroundColor: theme.vars.palette.surface.field,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(boardPaymentMetrics.sheetNoteFontSize),
  lineHeight: boardPaymentMetrics.sheetNoteLineHeight,
  color: theme.vars.palette.surface.ink,
  textWrap: 'pretty',
}));

/** RN-03: outra pessoa pode estar pagando agora, e o que falta pagar ainda não mostra isso. */
const PaymentInProgressNotice: React.FC<PaymentInProgressNoticeProps> = ({ pending }) => {
  return (
    <Root role="status">
      <Icon name="info" size={boardPaymentMetrics.noticeIconSize} />
      <span>{boardPaymentCopy.inProgress(formatCents(pending))}</span>
    </Root>
  );
};

export default PaymentInProgressNotice;
