'use client';

import { useRestaurant } from '@/hooks/use-restaurant';
import { formatCents } from '@/helpers/money';
import { isChargeTerminal, useBoardCharge, type ChargeAttempt } from '@/providers/board-charge';
import { useBoardSession } from '@/providers/board-session';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import type { BoardCharge } from '@/types/board-payment';

export type ChargePhase =
  | 'resuming'
  | 'waiting'
  | 'processing'
  | 'code-pending'
  | 'code-failed'
  | 'expired'
  | 'refused'
  | 'confirmed';

/** O que cada lugar da espera lê da tentativa: um só desenho de dados para as três esperas. */
export interface ChargeStep {
  attempt: ChargeAttempt;
  charge: BoardCharge | undefined;
  phase: ChargePhase;
  amountLabel: string;
  boardNumber: string | null;
  storeName: string | null;
  isOffline: boolean;
  isCanceling: boolean;
  isReading: boolean;
  /** A leitura da cobrança pendente falhou com a rede de pé: a espera continua, e a tela avisa que não atualizou. */
  isRefreshFailed: boolean;
  cancel: () => void;
  retryCode: () => void;
  retryRead: () => void;
  dismiss: () => void;
  /** Fechar a espera pendente não cancela; fechar um desfecho encerra a tentativa, porque não há o que retomar. */
  close: () => void;
}

export function resolveChargePhase(
  attempt: ChargeAttempt,
  charge: BoardCharge | undefined,
  isCodeFailed: boolean
): ChargePhase {
  if (attempt.status === 'paid') {
    return 'confirmed';
  }

  if (attempt.status === 'refused') {
    return 'refused';
  }

  if (attempt.status === 'expired') {
    return 'expired';
  }

  // a tentativa retomada do storage ainda não leu a cobrança: não há código para esperar, e "gerando" seria mentira
  if (attempt.isResumed && charge === undefined) {
    return 'resuming';
  }

  if (attempt.channel === 'card') {
    return 'processing';
  }

  if (charge?.pix !== undefined) {
    return 'waiting';
  }

  return isCodeFailed ? 'code-failed' : 'code-pending';
}

export function useChargeStep(): ChargeStep | null {
  const value = useBoardCharge();
  const session = useBoardSession();
  const restaurant = useRestaurant();
  const isOffline = useIsOffline();
  const { attempt, charge } = value;

  if (attempt === null) {
    return null;
  }

  const isCodeFailed = value.isCodeExhausted && !value.isReading;

  return {
    attempt,
    charge,
    phase: resolveChargePhase(attempt, charge, isCodeFailed),
    amountLabel: charge === undefined ? '' : formatCents(charge.amount),
    boardNumber: session.status === 'ready' ? session.movement.board.number : null,
    storeName: restaurant.data?.name ?? null,
    isOffline,
    isCanceling: value.isCanceling,
    isReading: value.isReading,
    isRefreshFailed: value.isReadFailed && !isOffline,
    cancel: () => void value.cancel(),
    retryCode: value.retryCode,
    retryRead: value.retryRead,
    dismiss: value.dismiss,
    close: isChargeTerminal(attempt) ? value.dismiss : value.closeView,
  };
}
