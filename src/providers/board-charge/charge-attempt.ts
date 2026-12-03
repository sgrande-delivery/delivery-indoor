import { isKnownChargeStatus, isTerminalChargeStatus } from '@/services/board-charge';
import type { BoardChargeStatus, PaymentChannel } from '@/types/board-payment';
import type { ChargeRecord } from './charge-record';

export interface ChargeAttempt {
  movementId: string;
  chargeId: string;
  channel: PaymentChannel;
  /** Do 201, e só em memória: é a prova de que este aparelho criou a cobrança. */
  cancelToken: string | null;
  /** O nome mandado; só em memória. `null` na tentativa retomada: o nome não vai para o storage. */
  person: string | null;
  /** Relógio local, para "Cobrança gerada às". */
  createdAt: number;
  /** O último visto; terminal é final. */
  status: BoardChargeStatus;
  /** Quando ESTE aparelho viu o `paid` com a espera aberta. */
  observedPaidAt: number | null;
  /** A espera pode ser fechada sem perder a cobrança. */
  isViewOpen: boolean;
  /** Retomada do storage e ainda sem a primeira leitura: o `paid` que ela traz não foi visto por este aparelho. */
  isResumed: boolean;
}

export interface StartAttemptInput {
  movementId: string;
  chargeId: string;
  channel: PaymentChannel;
  cancelToken: string | null;
  person: string;
  now: number;
}

export function startAttempt(input: StartAttemptInput): ChargeAttempt {
  return {
    movementId: input.movementId,
    chargeId: input.chargeId,
    channel: input.channel,
    cancelToken: input.cancelToken,
    person: input.person,
    createdAt: input.now,
    status: 'pending',
    observedPaidAt: null,
    isViewOpen: true,
    isResumed: false,
  };
}

/**
 * A tentativa que o registro do storage lembra: o registro diz que este aparelho criou a cobrança, e nada sobre o estado
 * dela, então nasce `pending` e a leitura decide. A espera só abre se a pessoa já está na página de pagamento.
 */
export function resumeAttempt(movementId: string, record: ChargeRecord, isOnPaymentRoute: boolean): ChargeAttempt {
  return {
    movementId,
    chargeId: record.charge_id,
    channel: record.channel,
    cancelToken: record.cancel_token,
    person: null,
    createdAt: record.created_at,
    status: 'pending',
    observedPaidAt: null,
    isViewOpen: isOnPaymentRoute,
    isResumed: true,
  };
}

/** A primeira leitura respondeu e a cobrança segue pendente: dali em diante o que chega, este aparelho viu chegar. */
export function settleResume(attempt: ChargeAttempt): ChargeAttempt {
  return attempt.isResumed ? { ...attempt, isResumed: false } : attempt;
}

/**
 * Estado terminal é final para aquele `charge_id`, e o mesmo estado repetido ou um valor que o app não conhece não
 * mudam nada: devolve a mesma referência, e quem chama a usa para saber se houve transição.
 */
export function applyChargeStatus(attempt: ChargeAttempt, status: string, now: number): ChargeAttempt {
  if (isTerminalChargeStatus(attempt.status) || !isKnownChargeStatus(status) || status === attempt.status) {
    return attempt;
  }

  return {
    ...attempt,
    status,
    observedPaidAt: status === 'paid' && attempt.isViewOpen && !attempt.isResumed ? now : attempt.observedPaidAt,
  };
}

export function openView(attempt: ChargeAttempt): ChargeAttempt {
  return attempt.isViewOpen ? attempt : { ...attempt, isViewOpen: true };
}

export function closeView(attempt: ChargeAttempt): ChargeAttempt {
  return attempt.isViewOpen ? { ...attempt, isViewOpen: false } : attempt;
}
