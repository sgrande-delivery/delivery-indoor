'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Button, Icon } from '@/components/ui';
import ConnectedWaiterCallButton from '@/components/waiter/ConnectedWaiterCallButton';
import { formatClockTime } from '@/helpers/clock-time';
import { elevations, fontFamilies, fontWeights, pxToRem } from '@/theme';
import type { PaymentMethodKey } from '@/types/board-payment';
import { cardCopy } from '../card/card-copy';
import { paymentMethodCopy } from '../options/payment-method-copy';
import StepFrame, { type StepLayout } from '../steps/StepFrame';
import { useLeaveToBoard } from '../steps/use-leave-to-board';
import type { ChargeStep } from '../steps/charge-step';
import OutcomeActions from './OutcomeActions';
import OutcomeHeading from './OutcomeHeading';
import ReceiptRow from './ReceiptRow';
import RemainingValue from './RemainingValue';
import { outcomeCopy } from './outcome-copy';
import { outcomeMetrics } from './outcome-metrics';

export interface PaymentConfirmedProps {
  step: ChargeStep;
  layout: StepLayout;
}

const Receipt = styled('section')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: outcomeMetrics.card.gap,
  boxSizing: 'border-box',
  inlineSize: '100%',
  maxInlineSize: outcomeMetrics.tablet.cardMaxInlineSize,
  paddingBlock: outcomeMetrics.card.paddingBlock,
  paddingInline: outcomeMetrics.card.paddingInline,
  borderRadius: outcomeMetrics.card.radius,
  backgroundColor: theme.vars.palette.surface.card,
  boxShadow: elevations.md,
  textAlign: 'start',
}));

const Divider = styled('hr')(({ theme }) => ({
  inlineSize: '100%',
  blockSize: outcomeMetrics.card.dividerHeight,
  margin: 0,
  border: 0,
  backgroundColor: theme.vars.palette.surface.line,
}));

const Paid = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(outcomeMetrics.card.amountFontSize),
  fontWeight: fontWeights.extraBold,
  color: theme.vars.palette.surface.ink,
}));

const Note = styled('p')(({ theme }) => ({
  margin: 0,
  maxInlineSize: outcomeMetrics.noteMaxInlineSize,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(outcomeMetrics.noteFontSize),
  lineHeight: outcomeMetrics.noteLineHeight,
  color: theme.vars.palette.surface.muted,
  textAlign: 'center',
  textWrap: 'pretty',
}));

function isMethodKey(channel: string): channel is PaymentMethodKey {
  return Object.prototype.hasOwnProperty.call(paymentMethodCopy, channel);
}

/**
 * A confirmação do pagamento, só com o `paid` da própria cobrança. O objeto da cobrança não traz hora, forma nem pessoa:
 * "Forma" e "No nome de" vêm da tentativa, e "Confirmado às" só existe se este aparelho viu o `paid` ao vivo. O `paid`
 * descoberto na volta (tentativa retomada do storage) não tem nome nem hora: o aparelho não os guardou nem viu.
 */
const PaymentConfirmed: React.FC<PaymentConfirmedProps> = ({ step, layout }) => {
  const leaveToBoard = useLeaveToBoard();
  const { attempt } = step;
  const method = isMethodKey(attempt.channel) ? paymentMethodCopy[attempt.channel] : null;

  function handleSeeBill(): void {
    leaveToBoard(step.dismiss);
  }

  return (
    <StepFrame layout={layout} isCentered>
      <OutcomeHeading
        layout={layout}
        tone="success"
        icon="check_circle"
        title={outcomeCopy.confirmedTitle}
        text={attempt.channel === 'card' ? cardCopy.confirmedText : outcomeCopy.confirmedText}
      />
      <Receipt>
        <ReceiptRow label={outcomeCopy.amountPaid}>
          <Paid>{step.amountLabel}</Paid>
        </ReceiptRow>
        <Divider />
        <ReceiptRow label={outcomeCopy.method}>
          {method !== null && <Icon name={method.icon} size={outcomeMetrics.card.methodIconSize} />}
          {method === null ? attempt.channel : method.name.sheet}
        </ReceiptRow>
        {attempt.person !== null && <ReceiptRow label={outcomeCopy.inNameOf}>{attempt.person}</ReceiptRow>}
        {attempt.observedPaidAt !== null && (
          <ReceiptRow label={outcomeCopy.confirmedAt}>{formatClockTime(attempt.observedPaidAt)}</ReceiptRow>
        )}
        <Divider />
        <ReceiptRow label={outcomeCopy.remaining}>
          <RemainingValue movementId={attempt.movementId} />
        </ReceiptRow>
      </Receipt>
      <OutcomeActions>
        <Button size="lg" fullWidth startIcon="receipt_long" onClick={handleSeeBill}>
          {outcomeCopy.seeBill}
        </Button>
        <ConnectedWaiterCallButton fullWidth size="lg" />
      </OutcomeActions>
      <Note>{layout === 'phone' ? outcomeCopy.notePhone : outcomeCopy.noteTablet}</Note>
    </StepFrame>
  );
};

export default PaymentConfirmed;
