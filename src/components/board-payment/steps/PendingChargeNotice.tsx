'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Button, Icon } from '@/components/ui';
import { useBoardCharge } from '@/providers/board-charge';
import { chargeFailureCopy } from '@/providers/board-charge/charge-failure-copy';
import { fontFamilies, pxToRem, radii } from '@/theme';
import { formatCents } from '@/helpers/money';
import { boardPaymentMetrics } from '../board-payment-metrics';
import { cardCopy } from '../card/card-copy';
import { outcomeCopy } from '../outcome/outcome-copy';

const Root = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: boardPaymentMetrics.noticeGap,
  paddingBlock: boardPaymentMetrics.noticePaddingBlock,
  paddingInline: boardPaymentMetrics.noticePaddingInline,
  borderRadius: radii.md,
  backgroundColor: theme.vars.palette.surface.field,
}));

const Text = styled('p')(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: boardPaymentMetrics.noticeGap,
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(boardPaymentMetrics.sheetNoteFontSize),
  lineHeight: boardPaymentMetrics.sheetNoteLineHeight,
  color: theme.vars.palette.surface.ink,
  textWrap: 'pretty',
}));

/**
 * No lugar do formulário da coluna, com uma cobrança em andamento: abrir um segundo Pix por baixo da espera fechada
 * criaria duas cobranças neste aparelho.
 */
const PendingChargeNotice: React.FC = () => {
  const { attempt, charge, openView } = useBoardCharge();

  if (attempt === null) {
    return null;
  }

  const isCard = attempt.channel === 'card';
  const pendingNotice = isCard ? cardCopy.pendingNotice : outcomeCopy.pendingNotice;

  return (
    <Root>
      <Text role="status">
        <Icon name="progress_activity" size={boardPaymentMetrics.noticeIconSize} />
        <span>{charge === undefined ? chargeFailureCopy.resuming : pendingNotice(formatCents(charge.amount))}</span>
      </Text>
      <Button variant="neutral" size="md" startIcon={isCard ? 'credit_card' : 'qr_code_2'} onClick={openView}>
        {isCard ? cardCopy.seePayment : outcomeCopy.seePix}
      </Button>
    </Root>
  );
};

export default PendingChargeNotice;
