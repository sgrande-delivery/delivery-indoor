import type { IconName } from '@/components/ui';
import type { ChargeInstrument, PaymentChannel, PaymentMethodKey } from '@/types/board-payment';

export interface PaymentCtaSpec {
  label: string;
  icon: IconName;
  channel: PaymentChannel;
  /** `null` quando o instrumento só existe depois de um passo: o token do cartão nasce no coletor. */
  instrument: ChargeInstrument | null;
  /** O passo que o toque abre antes da cobrança, em vez de criá-la. */
  opensStep: 'card' | null;
}

/**
 * O CTA de cada forma. Pix e cartão estão registrados: as carteiras entram aqui com o passo delas, e até lá, com
 * outra forma marcada, o rodapé não tem CTA.
 */
export function paymentCtaFor(method: PaymentMethodKey, amountLabel: string | null): PaymentCtaSpec | null {
  if (method === 'pix') {
    return {
      label: amountLabel === null ? 'Gerar Pix' : `Gerar Pix · ${amountLabel}`,
      icon: 'qr_code_2',
      channel: 'pix',
      instrument: { kind: 'pix', channel: 'pix' },
      opensStep: null,
    };
  }

  if (method === 'card') {
    return {
      label: amountLabel === null ? 'Pagar' : `Pagar ${amountLabel}`,
      icon: 'lock',
      channel: 'card',
      instrument: null,
      opensStep: 'card',
    };
  }

  return null;
}

const METHOD_KEYS: readonly PaymentMethodKey[] = ['pix', 'card', 'wallet_googlepay', 'wallet_nupay'];

function isMethodKey(channel: PaymentChannel): channel is PaymentMethodKey {
  return (METHOD_KEYS as readonly string[]).includes(channel);
}

/** O CTA de uma tentativa que já existe: o canal dela diz a forma, sem depender do que está marcado no formulário. */
export function paymentCtaForChannel(channel: PaymentChannel, amountLabel: string | null): PaymentCtaSpec | null {
  return isMethodKey(channel) ? paymentCtaFor(channel, amountLabel) : null;
}
