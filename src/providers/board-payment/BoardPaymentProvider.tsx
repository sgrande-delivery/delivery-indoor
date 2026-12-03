'use client';

import React, { createContext, PropsWithChildren, useCallback, useContext, useMemo, useState } from 'react';
import { useBoardSession } from '@/providers/board-session';
import type { AmountChoice, Cents, PaymentMethodKey } from '@/types/board-payment';

/** O passo do cartão: o nome de quem paga e o valor que o CTA mostrava. Não é tentativa, porque ainda não há cobrança. */
export interface CardStepInput {
  person: string;
  shownAmount: Cents;
}

export interface BoardPaymentValue {
  /** A forma que o cliente escolheu nesta mesa, ou `null` sem escolha: quem lê resolve a efetiva pelas pagáveis. */
  method: PaymentMethodKey | null;
  selectMethod: (key: PaymentMethodKey | null) => void;
  /** A escolha de quanto pagar, e nunca o valor: ele sai de `resolveAmount` a cada render, contra o saldo de agora. */
  amountChoice: AmountChoice;
  /** Trocar a escolha limpa a marca de tentativa, como digitar limpa o erro de vazio e de zero. */
  setAmountChoice: (choice: AmountChoice) => void;
  /** `true` depois de uma tentativa de pagar; é o que faz o erro de vazio e de zero aparecer. */
  isAmountAttempted: boolean;
  /** Quantas vezes o CTA foi tocado com o valor bloqueado: cada uma leva o foco ao campo, mesmo sem nada ter mudado. */
  amountAttemptCount: number;
  markAmountAttempted: () => void;
  /** Volta ao "tudo que falta", como depois de uma cobrança paga. */
  resetAmount: () => void;
  step: 'form' | 'card';
  /** O que o passo do cartão carrega, ou `null` fora dele. Nada do cartão passa por aqui. */
  cardStep: CardStepInput | null;
  openCardStep: (input: CardStepInput) => void;
  closeCardStep: () => void;
  /** Tokenizando ou criando a cobrança: fechar o passo agora não interromperia nada, e a pessoa acharia que sim. */
  isCardBusy: boolean;
  setCardBusy: (isBusy: boolean) => void;
}

interface StoredChoice {
  movementId: string;
  method: PaymentMethodKey | null;
  amount: AmountChoice;
  amountAttempts: number;
  cardStep: CardStepInput | null;
}

const INITIAL_AMOUNT: AmountChoice = { mode: 'full' };

const BoardPaymentContext = createContext<BoardPaymentValue | null>(null);

/**
 * A escolha do pagamento mora acima das rotas: girar o tablet troca o hospedeiro do formulário (página, folha ou
 * coluna) sem perder a forma. Ela é de uma movimentação, e a de outra mesa nunca é lida.
 */
export function BoardPaymentProvider({ children }: PropsWithChildren): React.ReactElement {
  const session = useBoardSession();
  const movementId = session.status === 'ready' ? session.sessionId : null;
  const [stored, setStored] = useState<StoredChoice | null>(null);
  const [isCardBusy, setCardBusy] = useState(false);

  const current = movementId !== null && stored?.movementId === movementId ? stored : null;
  const method = current?.method ?? null;
  const amountChoice = current?.amount ?? INITIAL_AMOUNT;
  const amountAttemptCount = current?.amountAttempts ?? 0;
  const cardStep = current?.cardStep ?? null;
  const isAmountAttempted = amountAttemptCount > 0;

  const update = useCallback(
    (change: (previous: StoredChoice) => Partial<StoredChoice>): void => {
      if (movementId === null) {
        return;
      }

      setStored(previous => {
        const base: StoredChoice =
          previous?.movementId === movementId
            ? previous
            : { movementId, method: null, amount: INITIAL_AMOUNT, amountAttempts: 0, cardStep: null };

        return { ...base, ...change(base) };
      });
    },
    [movementId]
  );

  const selectMethod = useCallback((key: PaymentMethodKey | null) => update(() => ({ method: key })), [update]);

  const setAmountChoice = useCallback(
    (choice: AmountChoice) => update(() => ({ amount: choice, amountAttempts: 0 })),
    [update]
  );

  const markAmountAttempted = useCallback(
    () => update(previous => ({ amountAttempts: previous.amountAttempts + 1 })),
    [update]
  );

  const resetAmount = useCallback(() => update(() => ({ amount: INITIAL_AMOUNT, amountAttempts: 0 })), [update]);

  const openCardStep = useCallback((input: CardStepInput) => update(() => ({ cardStep: input })), [update]);

  const closeCardStep = useCallback(() => update(() => ({ cardStep: null })), [update]);

  const value = useMemo<BoardPaymentValue>(
    () => ({
      method,
      selectMethod,
      amountChoice,
      setAmountChoice,
      isAmountAttempted,
      amountAttemptCount,
      markAmountAttempted,
      resetAmount,
      step: cardStep === null ? 'form' : 'card',
      cardStep,
      openCardStep,
      closeCardStep,
      isCardBusy,
      setCardBusy,
    }),
    [
      method,
      selectMethod,
      amountChoice,
      setAmountChoice,
      isAmountAttempted,
      amountAttemptCount,
      markAmountAttempted,
      resetAmount,
      cardStep,
      openCardStep,
      closeCardStep,
      isCardBusy,
    ]
  );

  return <BoardPaymentContext.Provider value={value}>{children}</BoardPaymentContext.Provider>;
}

export function useBoardPayment(): BoardPaymentValue {
  const value = useContext(BoardPaymentContext);

  if (!value) {
    throw new Error('useBoardPayment precisa estar dentro de BoardPaymentProvider');
  }

  return value;
}
