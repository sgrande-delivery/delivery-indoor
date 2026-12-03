'use client';

import { useCallback } from 'react';
import { formatCents } from '@/helpers/money';
import { PAY_OFFLINE_MESSAGE } from '@/helpers/pay-offline-copy';
import { useBoardPayment } from '@/providers/board-payment';
import { useBoardCharge, type AmountResolution, type StartChargeResult } from '@/providers/board-charge';
import { chargeFailureCopy } from '@/providers/board-charge/charge-failure-copy';
import { usePaymentToast } from '@/providers/board-charge/payment-toast';
import type { BoardPaymentOptions, Cents, ChargeInstrument, PaymentChannel } from '@/types/board-payment';
import { computeResolvedAmount } from '../amount/use-resolved-amount';
import { cardCopy } from '../card/card-copy';
import { isPayable, resolvePaymentMethods } from '../options/payment-methods';
import { outcomeCopy } from '../outcome/outcome-copy';
import { pixCopy } from '../pix/pix-copy';
import type { PaymentCtaSpec } from './payment-cta';

/** A frase própria da recusa traduzida não mostra o código; a falha sem resposta, o 5xx e o código fora do mapa mostram. */
function failureMessage(result: { code: string | null; message?: string }, channel: PaymentChannel): string {
  if (result.message !== undefined) {
    return result.message;
  }

  const generic = channel === 'card' ? cardCopy.chargeFailed : outcomeCopy.generateFailed;

  return result.code === null ? generic : `${generic} ${result.code}`;
}

export interface StartChargeArgs {
  cta: PaymentCtaSpec;
  person: string;
  shownAmount: Cents | null;
  /** Vem de "Gerar outro" ou "Tentar de novo": o valor da tela é o da tentativa velha, e o formulário o atualiza. */
  isFromOutcome?: boolean;
  /** O instrumento que só existe depois de um passo (o token do cartão); sem ele vale o do `cta`. */
  instrument?: ChargeInstrument;
  /** O desfecho do `start`, para o passo que o chamou saber se a cobrança nasceu. */
  onResult?: (result: StartChargeResult) => void;
}

/**
 * O toque que cria a cobrança, com o que a tela faz de cada desfecho do provider. A validação do valor e o nome vêm
 * antes, de quem chama; a releitura do saldo, que decide se o valor ainda vale, vem dentro do provider.
 */
export function useStartCharge(): (args: StartChargeArgs) => Promise<void> {
  const { amountChoice, markAmountAttempted } = useBoardPayment();
  const { start, dismiss } = useBoardCharge();
  const { showAfterRender } = usePaymentToast();

  const startCharge = useCallback(
    async (args: StartChargeArgs): Promise<void> => {
      const resolve = (options: BoardPaymentOptions): AmountResolution => {
        const { resolved } = computeResolvedAmount(amountChoice, options);

        return resolved.ok ? { ok: true, amount: resolved.amount, split_mode: resolved.split_mode } : { ok: false };
      };

      const instrument = args.instrument ?? args.cta.instrument;

      if (instrument === null) {
        return;
      }

      const result = await start({
        channel: args.cta.channel,
        instrument,
        person: args.person,
        shownAmount: args.shownAmount,
        resolve,
        hasPayableMethod: options => resolvePaymentMethods(options).some(isPayable),
      });

      args.onResult?.(result);

      if (result.kind === 'created' || result.kind === 'ignored') {
        return;
      }

      if (result.kind === 'offline') {
        showAfterRender({ message: PAY_OFFLINE_MESSAGE, variant: 'warning' });

        return;
      }

      if (result.kind === 'invalid') {
        if (args.isFromOutcome) {
          dismiss();
        } else {
          markAmountAttempted();
        }

        return;
      }

      if (result.kind === 'throttled') {
        showAfterRender({ message: chargeFailureCopy.throttled, variant: 'warning' });

        return;
      }

      if (result.kind === 'table_gone') {
        return;
      }

      if (result.kind === 'held_unavailable') {
        showAfterRender({ message: cardCopy.heldUnavailable, variant: 'info' });

        return;
      }

      if (result.kind === 'state_changed') {
        if (args.isFromOutcome) {
          dismiss();
        }

        return;
      }

      if (result.kind === 'balance_changed') {
        if (args.isFromOutcome) {
          dismiss();
        } else if (result.isAmountInvalid) {
          markAmountAttempted();
        }

        showAfterRender({ message: outcomeCopy.balanceChanged(formatCents(result.remaining)), variant: 'info' });

        return;
      }

      // o token do cartão é de uso único: quem repete é o botão do passo, que decide se reaproveita o da chave em aberto
      showAfterRender({
        message: failureMessage(result, args.cta.channel),
        variant: 'error',
        ...(result.message === undefined &&
          args.cta.channel !== 'card' && {
            action: { label: pixCopy.retry, onClick: () => void startCharge(args) },
          }),
      });
    },
    [amountChoice, dismiss, markAmountAttempted, showAfterRender, start]
  );

  return startCharge;
}
