'use client';

import React from 'react';
import InlineError from '@/components/error/InlineError';
import { chargeFailureCopy } from '@/providers/board-charge/charge-failure-copy';
import type { ChargeStep } from './charge-step';

export interface ChargeRefreshFailedProps {
  step: ChargeStep;
}

/**
 * A leitura da cobrança que falhou com a espera na tela: a cobrança pode ser paga do mesmo jeito, então a espera
 * continua e esta linha só avisa que ela não está atualizando. Some na primeira leitura boa.
 */
const ChargeRefreshFailed: React.FC<ChargeRefreshFailedProps> = ({ step }) => {
  if (!step.isRefreshFailed) {
    return null;
  }

  return <InlineError message={chargeFailureCopy.refreshFailed} onRetry={step.retryRead} isRetrying={step.isReading} />;
};

export default ChargeRefreshFailed;
