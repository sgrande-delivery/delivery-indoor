'use client';

import React from 'react';
import { Button } from '@/components/ui';
import { useBoardCharge } from '@/providers/board-charge';
import { paymentCtaForChannel } from '../cta/payment-cta';
import { useStartCharge } from '../cta/use-start-charge';
import OutcomeActions from '../outcome/OutcomeActions';
import OutcomeHeading from '../outcome/OutcomeHeading';
import StepFrame, { type StepLayout } from '../steps/StepFrame';
import SwitchMethodButton from '../steps/SwitchMethodButton';
import type { ChargeStep } from '../steps/charge-step';
import { pixCopy } from './pix-copy';

export interface PixExpiredProps {
  step: ChargeStep;
  layout: StepLayout;
}

/**
 * Quem diz que o Pix expirou é o servidor. Gerar outro refaz a releitura do saldo com o nome da tentativa, sem perguntar
 * de novo, e "trocar forma" encerra a tentativa e volta ao formulário.
 */
const PixExpired: React.FC<PixExpiredProps> = ({ step, layout }) => {
  const { isCreating } = useBoardCharge();
  const startCharge = useStartCharge();
  const cta = paymentCtaForChannel(step.attempt.channel, null);

  function handleGenerateAnother(): void {
    if (cta === null || step.charge === undefined) {
      return;
    }

    void startCharge({ cta, person: step.attempt.person, shownAmount: step.charge.amount, isFromOutcome: true });
  }

  return (
    <StepFrame layout={layout} isCentered>
      <OutcomeHeading
        layout={layout}
        tone="warn"
        icon="timer"
        title={pixCopy.expiredTitle}
        text={pixCopy.expiredNote}
      />
      <OutcomeActions>
        <Button
          size="lg"
          fullWidth
          startIcon="qr_code_2"
          loading={isCreating}
          disabled={step.isOffline}
          onClick={handleGenerateAnother}
        >
          {pixCopy.generateAnother(step.amountLabel)}
        </Button>
        <SwitchMethodButton step={step} fullWidth />
      </OutcomeActions>
    </StepFrame>
  );
};

export default PixExpired;
