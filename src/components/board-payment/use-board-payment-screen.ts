'use client';

import { useMemo } from 'react';
import { useBoardPaymentOptions } from '@/hooks/use-board-payment-options';
import { useQueryScreenState, type QueryScreenState } from '@/hooks/use-query-screen-state';
import { useBoardSession } from '@/providers/board-session';
import { remainingCents } from '@/services/board-payment-options';
import type { BoardPaymentOptions, Cents } from '@/types/board-payment';
import { resolvePaymentMethods, type PaymentMethodOption } from './options/payment-methods';
import { resolvePaymentScreenState, type PaymentScreenState } from './state/payment-screen-state';

export interface BoardPaymentScreen {
  state: PaymentScreenState;
  query: QueryScreenState;
  options: BoardPaymentOptions | undefined;
  methods: PaymentMethodOption[];
  /** `null` até a leitura chegar. */
  remaining: Cents | null;
  boardNumber: string | null;
}

/** A leitura e o estado da tela, iguais nos três lugares; cada hospedeiro decide só o que desenhar em cada estado. */
export function useBoardPaymentScreen(): BoardPaymentScreen {
  const session = useBoardSession();
  const query = useBoardPaymentOptions(session.status === 'ready' ? session.sessionId : null);
  const screen = useQueryScreenState(query);
  const options = query.data;
  const methods = useMemo(() => (options === undefined ? [] : resolvePaymentMethods(options)), [options]);
  const state = resolvePaymentScreenState({ view: screen.view, options, methods });

  return {
    state,
    query: screen,
    options,
    methods,
    remaining: options === undefined ? null : remainingCents(options),
    boardNumber: session.status === 'ready' ? session.movement.board.number : null,
  };
}
