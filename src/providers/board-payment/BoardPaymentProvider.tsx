'use client';

import React, { createContext, PropsWithChildren, useCallback, useContext, useMemo, useState } from 'react';
import { useBoardSession } from '@/providers/board-session';
import type { PaymentMethodKey } from '@/types/board-payment';

export interface BoardPaymentValue {
  /** A forma que o cliente escolheu nesta mesa, ou `null` sem escolha: quem lê resolve a efetiva pelas pagáveis. */
  method: PaymentMethodKey | null;
  selectMethod: (key: PaymentMethodKey | null) => void;
}

interface StoredChoice {
  movementId: string;
  method: PaymentMethodKey | null;
}

const BoardPaymentContext = createContext<BoardPaymentValue | null>(null);

/**
 * A escolha do pagamento mora acima das rotas: girar o tablet troca o hospedeiro do formulário (página, folha ou
 * coluna) sem perder a forma. Ela é de uma movimentação, e a de outra mesa nunca é lida.
 */
export function BoardPaymentProvider({ children }: PropsWithChildren): React.ReactElement {
  const session = useBoardSession();
  const movementId = session.status === 'ready' ? session.sessionId : null;
  const [stored, setStored] = useState<StoredChoice | null>(null);

  const method = movementId !== null && stored?.movementId === movementId ? stored.method : null;

  const selectMethod = useCallback(
    (key: PaymentMethodKey | null): void => {
      if (movementId === null) {
        return;
      }

      setStored({ movementId, method: key });
    },
    [movementId]
  );

  const value = useMemo<BoardPaymentValue>(() => ({ method, selectMethod }), [method, selectMethod]);

  return <BoardPaymentContext.Provider value={value}>{children}</BoardPaymentContext.Provider>;
}

export function useBoardPayment(): BoardPaymentValue {
  const value = useContext(BoardPaymentContext);

  if (!value) {
    throw new Error('useBoardPayment precisa estar dentro de BoardPaymentProvider');
  }

  return value;
}
