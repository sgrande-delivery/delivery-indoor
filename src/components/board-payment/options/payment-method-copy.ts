import type { IconName } from '@/components/ui';
import type { PaymentMethodKey } from '@/types/board-payment';
import type { PaymentMethodBlock, PaymentPlacement } from './payment-methods';

interface MethodCopy {
  icon: IconName;
  name: Record<PaymentPlacement, string>;
  support: Record<PaymentPlacement, string>;
}

/** Nome e apoio de cada canal por formato. O tablet diz onde a ação acontece e nunca oferece meio de pagamento de ninguém (RN-05). */
export const paymentMethodCopy: Record<PaymentMethodKey, MethodCopy> = {
  pix: {
    icon: 'qr_code_2',
    name: { page: 'Pix', sheet: 'Pix', column: 'Pix' },
    support: { page: 'Aprovação na hora', sheet: 'QR na tela da mesa', column: 'QR na tela' },
  },
  card: {
    icon: 'credit_card',
    name: { page: 'Cartão de crédito', sheet: 'Crédito', column: 'Crédito' },
    support: { page: 'digitar cartão', sheet: 'digitar cartão', column: 'digitar cartão' },
  },
  wallet_googlepay: {
    icon: 'account_balance_wallet',
    name: { page: 'Google Pay', sheet: 'Google Pay', column: 'Google Pay' },
    support: {
      page: 'Cartões salvos na sua conta Google',
      sheet: 'abre por QR no seu celular',
      column: 'no seu celular',
    },
  },
  wallet_nupay: {
    icon: 'account_balance',
    name: { page: 'NuPay', sheet: 'NuPay', column: 'NuPay' },
    support: {
      page: 'Pague direto pelo app do Nubank',
      sheet: 'abre por QR no seu celular',
      column: 'no seu celular',
    },
  },
};

const DEFAULT_UNAVAILABLE = 'Indisponível no momento';

const UNAVAILABLE_SUPPORT: Partial<Record<PaymentMethodBlock, string>> = {
  not_homologated: 'Indisponível: a loja ainda não concluiu o cadastro',
};

export function resolveUnavailableSupport(block: PaymentMethodBlock): string {
  return UNAVAILABLE_SUPPORT[block] ?? DEFAULT_UNAVAILABLE;
}
