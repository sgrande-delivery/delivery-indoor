'use client';

import React from 'react';
import { Button } from '@/components/ui';
import type { ButtonVariant } from '@/components/ui';
import { pixCopy } from '../pix/pix-copy';
import type { ChargeStep } from './charge-step';

export interface SwitchMethodButtonProps {
  step: ChargeStep;
  variant?: ButtonVariant;
  label?: string;
  fullWidth?: boolean;
}

/**
 * "Trocar forma de pagamento": pede o cancelamento e volta ao formulário com o valor mantido (RF-13). Com a rede fora
 * fica desabilitado, porque o pedido nasceria pausado e o cliente esperaria uma resposta que não vem.
 */
const SwitchMethodButton: React.FC<SwitchMethodButtonProps> = ({
  step,
  variant = 'ghost',
  label = pixCopy.switchMethod,
  fullWidth,
}) => {
  return (
    <Button
      variant={variant}
      size="md"
      fullWidth={fullWidth}
      loading={step.isCanceling}
      disabled={step.isOffline}
      onClick={step.cancel}
    >
      {label}
    </Button>
  );
};

export default SwitchMethodButton;
