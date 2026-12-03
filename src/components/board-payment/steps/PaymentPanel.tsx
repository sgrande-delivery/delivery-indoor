'use client';

import React from 'react';
import { Overlay } from '@/components/ui';
import { cardCopy } from '../card/card-copy';
import { pixCopy } from '../pix/pix-copy';
import ChargeStepContent from './ChargeStepContent';
import PaymentToastAnnouncer from './PaymentToastAnnouncer';
import { useChargeStep } from './charge-step';

/**
 * O lugar da espera no tablet deitado: o `Overlay` de 540 sobre a conta, que continua ao fundo. O título diz o que fazer
 * quando o QR está na tela, e "Pagar com Pix" nos outros estados.
 */
const PaymentPanel: React.FC = () => {
  const step = useChargeStep();

  if (step === null) {
    return null;
  }

  const title =
    step.phase === 'waiting' ? pixCopy.aimCamera : step.attempt.channel === 'card' ? cardCopy.title : pixCopy.title;

  return (
    <Overlay
      open
      onClose={step.close}
      header={{ title, subtitle: pixCopy.storeLine(step.storeName, step.boardNumber) }}
    >
      <ChargeStepContent step={step} layout="panel" />
      <PaymentToastAnnouncer />
    </Overlay>
  );
};

export default PaymentPanel;
