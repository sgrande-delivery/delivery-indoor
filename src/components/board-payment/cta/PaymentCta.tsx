'use client';

import React from 'react';
import { Button } from '@/components/ui';
import { formatCents } from '@/helpers/money';
import { useBoardCharge } from '@/providers/board-charge';
import { useBoardPayment } from '@/providers/board-payment';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { useResolvedAmount } from '../amount/use-resolved-amount';
import { resolveSelectedMethod, type PaymentMethodOption } from '../options/payment-methods';
import { usePayerName } from '../use-payer-name';
import { paymentCtaFor } from './payment-cta';
import { useStartCharge } from './use-start-charge';

export interface PaymentCtaProps {
  options: BoardPaymentOptions;
  methods: readonly PaymentMethodOption[];
}

/**
 * O CTA da forma marcada, no lugar que o rodapé reserva. O toque faz, nesta ordem: valida o valor, pede o nome e entrega
 * ao provider, que relê o saldo antes do `POST`. Com uma tentativa em curso ele não aparece: a espera ocupa o lugar.
 */
const PaymentCta: React.FC<PaymentCtaProps> = ({ options, methods }) => {
  const { method: preferred, markAmountAttempted } = useBoardPayment();
  const { attempt, isCreating } = useBoardCharge();
  const isOffline = useIsOffline();
  const { resolved } = useResolvedAmount(options);
  const selectedKey = resolveSelectedMethod(preferred, methods);
  const cta =
    selectedKey === null ? null : paymentCtaFor(selectedKey, resolved.ok ? formatCents(resolved.amount) : null);
  const payer = usePayerName(cta?.label ?? '');
  const startCharge = useStartCharge();

  if (cta === null || attempt !== null) {
    return null;
  }

  async function handleClick(): Promise<void> {
    if (cta === null) {
      return;
    }

    if (!resolved.ok) {
      markAmountAttempted();

      return;
    }

    const person = await payer.ensureName();

    if (person === null) {
      return;
    }

    await startCharge({ cta, person, shownAmount: resolved.amount });
  }

  return (
    <>
      <Button
        size="lg"
        fullWidth
        startIcon={cta.icon}
        loading={isCreating}
        disabled={isOffline}
        onClick={() => void handleClick()}
      >
        {cta.label}
      </Button>
      {payer.dialog}
    </>
  );
};

export default PaymentCta;
