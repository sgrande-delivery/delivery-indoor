'use client';

import React from 'react';
import CardProcessing from '../card/CardProcessing';
import ChargeRefused from '../outcome/ChargeRefused';
import PaymentConfirmed from '../outcome/PaymentConfirmed';
import PixCodePending from '../pix/PixCodePending';
import PixExpired from '../pix/PixExpired';
import PixWaitingFullScreen from '../pix/PixWaitingFullScreen';
import PixWaitingPanel from '../pix/PixWaitingPanel';
import PixWaitingPhone from '../pix/PixWaitingPhone';
import ChargeResuming from './ChargeResuming';
import type { ChargeStep } from './charge-step';
import type { StepLayout } from './StepFrame';

export interface ChargeStepContentProps {
  step: ChargeStep;
  layout: StepLayout;
}

/** O estado da tentativa escolhe a peça; o lugar escolhe só a moldura. A espera é a única com desenho por lugar. */
const ChargeStepContent: React.FC<ChargeStepContentProps> = ({ step, layout }) => {
  const { phase, charge } = step;

  if (phase === 'confirmed') {
    return <PaymentConfirmed step={step} layout={layout} />;
  }

  if (phase === 'processing') {
    return <CardProcessing step={step} layout={layout} />;
  }

  if (phase === 'refused' || (phase === 'expired' && step.attempt.channel === 'card')) {
    return <ChargeRefused step={step} layout={layout} />;
  }

  if (phase === 'expired') {
    return <PixExpired step={step} layout={layout} />;
  }

  if (phase === 'resuming') {
    return <ChargeResuming step={step} layout={layout} />;
  }

  if (phase === 'code-pending' || phase === 'code-failed' || charge?.pix === undefined) {
    return <PixCodePending step={step} layout={layout} isFailed={phase === 'code-failed'} />;
  }

  if (layout === 'phone') {
    return <PixWaitingPhone step={step} pix={charge.pix} />;
  }

  return layout === 'fullscreen' ? (
    <PixWaitingFullScreen step={step} pix={charge.pix} />
  ) : (
    <PixWaitingPanel step={step} pix={charge.pix} />
  );
};

export default ChargeStepContent;
