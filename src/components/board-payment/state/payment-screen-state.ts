import type { ScreenView } from '@/hooks/use-query-screen-state';
import { remainingCents } from '@/services/board-payment-options';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { isPayable, type PaymentMethodOption } from '../options/payment-methods';

export type PaymentScreenState = 'skeleton' | 'error' | 'nothing-due' | 'paid' | 'no-online-payment' | 'form';

interface PaymentScreenInput {
  view: ScreenView;
  options: BoardPaymentOptions | undefined;
  methods: readonly PaymentMethodOption[];
}

/** Movimentação fechada não chega aqui: o portão da sessão troca a rota pela tela "sem mesa". */
export function resolvePaymentScreenState({ view, options, methods }: PaymentScreenInput): PaymentScreenState {
  if (view === 'error') {
    return 'error';
  }

  if (view === 'skeleton' || options === undefined) {
    return 'skeleton';
  }

  if (options.amount_due === 0) {
    return 'nothing-due';
  }

  if (remainingCents(options) <= 0) {
    return 'paid';
  }

  return methods.some(isPayable) ? 'form' : 'no-online-payment';
}
