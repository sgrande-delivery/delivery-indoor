'use client';

import { useBoardPayment } from '@/providers/board-payment';
import { remainingCents } from '@/services/board-payment-options';
import type { BoardPaymentOptions, Cents } from '@/types/board-payment';
import {
  MAX_SPLIT_PEOPLE,
  MIN_SPLIT_PEOPLE,
  resolveAmount,
  splitPeopleFor,
  type AmountChoice,
  type ResolvedAmount,
} from './board-payment-amount';

export interface ResolvedAmountState {
  /** A escolha efetiva: com `pax` do servidor, o número de pessoas é o dele e não o que ficou guardado. */
  choice: AmountChoice;
  /** O valor de agora, derivado do saldo de agora: pronto para o corpo da cobrança, `{ amount, split_mode }`. */
  resolved: ResolvedAmount;
  remaining: Cents;
  people: { people: number; fromServer: boolean };
}

/**
 * A escolha contra a leitura de `payment-options`, sem React: é o que o CTA chama de novo com o saldo relido antes de
 * criar a cobrança (RN-01).
 */
export function computeResolvedAmount(amountChoice: AmountChoice, options: BoardPaymentOptions): ResolvedAmountState {
  const remaining = remainingCents(options);
  const fromPax = splitPeopleFor(options.pax);
  // o `pax` do servidor passa de 20, mas o que o cliente escolhe fica na faixa do stepper
  const chosenPeople =
    amountChoice.mode === 'equal'
      ? Math.min(MAX_SPLIT_PEOPLE, Math.max(MIN_SPLIT_PEOPLE, amountChoice.people))
      : fromPax.people;
  const people = fromPax.fromServer ? fromPax : { people: chosenPeople, fromServer: false };
  const choice: AmountChoice = amountChoice.mode === 'equal' ? { mode: 'equal', people: people.people } : amountChoice;

  return { choice, resolved: resolveAmount(choice, remaining), remaining, people };
}

/** A escolha do provider contra a leitura de `payment-options`: nada é guardado, e a releitura da conta vale sozinha (RN-01). */
export function useResolvedAmount(options: BoardPaymentOptions): ResolvedAmountState {
  const { amountChoice } = useBoardPayment();

  return computeResolvedAmount(amountChoice, options);
}
