'use client';

import React from 'react';
import { Button } from '@/components/ui';
import { useBoardCharge } from '@/providers/board-charge';
import { paymentCtaForChannel } from '../cta/payment-cta';
import { useStartCharge } from '../cta/use-start-charge';
import StepFrame, { type StepLayout } from '../steps/StepFrame';
import type { ChargeStep } from '../steps/charge-step';
import OutcomeActions from './OutcomeActions';
import OutcomeHeading from './OutcomeHeading';
import { outcomeCopy } from './outcome-copy';
import { resolveRefusalCopy } from './refusal-copy';
import { useRetryPerson } from './use-retry-person';

export interface ChargeRefusedProps {
  step: ChargeStep;
  layout: StepLayout;
}

/**
 * A recusa vale para toda forma de pagamento. "Tentar de novo" refaz a cobrança com a mesma escolha e uma chave nova, e
 * "Escolher outra forma" volta ao formulário, sem cancelar nada: uma cobrança recusada já está encerrada.
 */
const ChargeRefused: React.FC<ChargeRefusedProps> = ({ step, layout }) => {
  const { isCreating } = useBoardCharge();
  const startCharge = useStartCharge();
  const reason = step.charge?.refusal_reason ?? null;
  const copy = resolveRefusalCopy(reason);
  // o evento chega antes do motivo: com a leitura em curso a frase de `unknown` seria a errada por um instante
  const isResolving = step.isReading && reason === null;
  const cta = paymentCtaForChannel(step.attempt.channel, null);

  const retry = useRetryPerson(step.attempt, cta?.label ?? '');

  async function handleTryAgain(): Promise<void> {
    if (cta === null || step.charge === undefined) {
      return;
    }

    const person = await retry.ensurePerson();

    if (person !== null) {
      await startCharge({ cta, person, shownAmount: step.charge.amount, isFromOutcome: true });
    }
  }

  return (
    <>
      <StepFrame layout={layout} isCentered>
        <OutcomeHeading
          layout={layout}
          tone="danger"
          icon="error"
          title={isResolving ? null : copy.title}
          text={isResolving ? null : copy.support}
        />
        <OutcomeActions>
          <Button
            size="lg"
            fullWidth
            startIcon="refresh"
            loading={isCreating}
            disabled={step.isOffline}
            onClick={() => void handleTryAgain()}
          >
            {outcomeCopy.refusedTryAgain}
          </Button>
          <Button variant="ghost" size="md" fullWidth onClick={step.dismiss}>
            {outcomeCopy.refusedOtherMethod}
          </Button>
        </OutcomeActions>
      </StepFrame>
      {retry.dialog}
    </>
  );
};

export default ChargeRefused;
