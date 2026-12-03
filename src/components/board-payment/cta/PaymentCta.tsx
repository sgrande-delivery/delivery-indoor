'use client';

import React from 'react';
import { Button } from '@/components/ui';
import { formatCents } from '@/helpers/money';
import { useBoardCharge } from '@/providers/board-charge';
import { useBoardPayment } from '@/providers/board-payment';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import { isSamePayer } from '@/services/person-identity';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { cardCopy } from '../card/card-copy';
import { useResolvedAmount } from '../amount/use-resolved-amount';
import { resolveSelectedMethod, type PaymentMethodOption } from '../options/payment-methods';
import { usePayerName } from '../use-payer-name';
import { usePaymentPlacement } from '../use-payment-placement';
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
  const { method: preferred, markAmountAttempted, openCardStep } = useBoardPayment();
  const { attempt, isCreating, unresolvedCard, discardUnresolvedCard } = useBoardCharge();
  const { isPhone } = usePaymentPlacement();
  const isOffline = useIsOffline();
  const { resolved } = useResolvedAmount(options);
  const selectedKey = resolveSelectedMethod(preferred, methods);
  const cta =
    selectedKey === null ? null : paymentCtaFor(selectedKey, resolved.ok ? formatCents(resolved.amount) : null);
  const heldLabel = cta?.opensStep === 'card' && unresolvedCard !== null ? cardCopy.continueLabel : null;
  const payer = usePayerName(heldLabel ?? cta?.label ?? '');
  const startCharge = useStartCharge();

  if (cta === null || attempt !== null) {
    return null;
  }

  async function handleClick(): Promise<void> {
    if (cta === null) {
      return;
    }

    const held = cta.opensStep === 'card' ? unresolvedCard : null;

    // no celular o aparelho é da pessoa, e o retry de um cartão sem resposta é a mesma tentativa: ninguém é perguntado de novo
    if (held !== null && isPhone) {
      openCardStep({ person: held.person, shownAmount: held.amount });

      return;
    }

    if (!resolved.ok && held === null) {
      markAmountAttempted();

      return;
    }

    const person = await payer.ensureName();

    if (person === null) {
      return;
    }

    // no tablet o nome é pedido a cada pagamento (RN-05): o retido só volta para quem o digitou, e outro nome é outra
    // tentativa, com cartão e chave novos
    if (held !== null) {
      if (isSamePayer(person, held.person)) {
        openCardStep({ person: held.person, shownAmount: held.amount });

        return;
      }

      discardUnresolvedCard();
    }

    if (!resolved.ok) {
      markAmountAttempted();

      return;
    }

    if (cta.opensStep === 'card') {
      openCardStep({ person, shownAmount: resolved.amount });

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
