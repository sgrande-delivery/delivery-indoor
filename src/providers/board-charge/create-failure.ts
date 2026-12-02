import { isAxiosError } from 'axios';
import type { QueryClient } from '@tanstack/react-query';
import { readErrorCode } from '@/services/api-error-interceptor';
import { boardMovementQueryKey, isBoardMovementNotFound } from '@/services/board-movement';
import {
  boardPaymentOptionsQueryKey,
  fetchBoardPaymentOptions,
  remainingCents,
} from '@/services/board-payment-options';
import { resolveErrorCode } from '@/services/http-error-code';
import type { BoardMovementDetail } from '@/types/board-movement';
import type { BoardPaymentOptions, Cents } from '@/types/board-payment';
import { classifyCreateFailure } from './charge-failure';
import { chargeFailureCopy, messageForChargeCode } from './charge-failure-copy';
import { reportChargeBug } from './report-charge-bug';

export type CreateFailureResult =
  /** O genérico, e o `code` só onde a frase não explica (rede, 5xx, código fora do mapa). */
  | { kind: 'failed'; code: string | null; message?: string }
  | { kind: 'throttled' }
  /** A releitura mostrou a mesa fechada, liberada ou inexistente: quem fala é o portão da sessão. */
  | { kind: 'table_gone' }
  /** A releitura mudou o estado da conta (paga, sem forma pagável): a tela já virou o estado que cabe. */
  | { kind: 'state_changed' }
  /** O valor da escolha já não vale contra o saldo relido: o aviso da conta mudou, e o campo se for o caso. */
  | { kind: 'balance_changed'; remaining: Cents; isAmountInvalid: boolean };

export interface CreateFailureContext {
  error: unknown;
  queryClient: QueryClient;
  movementId: string;
  sentAmount: Cents;
  resolve: (options: BoardPaymentOptions) => { ok: true; amount: Cents } | { ok: false };
  /** A forma pagável é regra da tela de opções; quem chama a empresta, e o provider não importa de `components`. */
  hasPayableMethod: (options: BoardPaymentOptions) => boolean;
}

function readCode(error: unknown): string | undefined {
  return isAxiosError(error) ? readErrorCode(error.response?.data) : undefined;
}

function failed(error: unknown): CreateFailureResult {
  const message = messageForChargeCode(readCode(error));

  return message === null ? { kind: 'failed', code: resolveErrorCode(error) } : { kind: 'failed', code: null, message };
}

type MovementVerdict = 'open' | 'closed' | 'stale';

/**
 * O que a releitura da movimentação disse. `closed`: a resposta traz a mesa encerrada, ou nada que a mantenha de pé, e o
 * portão da sessão troca a tela. `stale`: o 404 chegou, mas a sessão guarda o dado antigo e segue `ready`, então o
 * portão não troca nada e quem avisa é a tela de pagamento.
 */
function readMovementVerdict(queryClient: QueryClient, movementId: string): MovementVerdict {
  const state = queryClient.getQueryState<BoardMovementDetail>(boardMovementQueryKey(movementId));

  if (state?.status === 'error' && isBoardMovementNotFound(state.error)) {
    return state.data === undefined ? 'closed' : 'stale';
  }

  return state?.data !== undefined && !state.data.is_open ? 'closed' : 'open';
}

async function rereadMovement(queryClient: QueryClient, movementId: string): Promise<MovementVerdict> {
  await queryClient.invalidateQueries({ queryKey: boardMovementQueryKey(movementId) });

  return readMovementVerdict(queryClient, movementId);
}

async function rereadOptions(queryClient: QueryClient, movementId: string): Promise<BoardPaymentOptions | null> {
  try {
    return await queryClient.fetchQuery({
      queryKey: boardPaymentOptionsQueryKey(movementId),
      queryFn: () => fetchBoardPaymentOptions(movementId),
      staleTime: 0,
      networkMode: 'always',
    });
  } catch {
    return null;
  }
}

function verdictToResult(verdict: MovementVerdict, error: unknown): CreateFailureResult {
  if (verdict === 'closed') {
    return { kind: 'table_gone' };
  }

  return verdict === 'stale' ? { kind: 'failed', code: null, message: chargeFailureCopy.tableClosed } : failed(error);
}

async function resolveBusinessFailure(context: CreateFailureContext): Promise<CreateFailureResult> {
  const { error, queryClient, movementId, sentAmount, resolve, hasPayableMethod } = context;
  const fresh = await rereadOptions(queryClient, movementId);

  if (fresh === null) {
    return failed(error);
  }

  if (remainingCents(fresh) <= 0 || !hasPayableMethod(fresh)) {
    return { kind: 'state_changed' };
  }

  const resolved = resolve(fresh);

  if (!resolved.ok) {
    return { kind: 'balance_changed', remaining: remainingCents(fresh), isAmountInvalid: true };
  }

  return resolved.amount === sentAmount
    ? failed(error)
    : { kind: 'balance_changed', remaining: remainingCents(fresh), isAmountInvalid: false };
}

/**
 * O que a tela faz de cada recusa da criação: o 4xx de negócio relê o estado que descreve (o nome do código não decide
 * nada, porque a api ainda pode renomeá-lo), a recusa de corpo é bug do app e vai para o log sem repetir, e o
 * genérico fica para o que não tem conserto aqui.
 */
export async function resolveCreateFailure(context: CreateFailureContext): Promise<CreateFailureResult> {
  const { error, queryClient, movementId } = context;
  const kind = classifyCreateFailure(error);

  if (kind === 'throttled') {
    return { kind: 'throttled' };
  }

  if (kind === 'validation') {
    reportChargeBug(error);

    return failed(error);
  }

  if (kind === 'business') {
    return resolveBusinessFailure(context);
  }

  if (kind === 'not_found') {
    return verdictToResult(await rereadMovement(queryClient, movementId), error);
  }

  if (kind === 'board_closed_or_paid') {
    const [verdict, options] = await Promise.all([
      rereadMovement(queryClient, movementId),
      rereadOptions(queryClient, movementId),
    ]);

    if (verdict !== 'open') {
      return verdictToResult(verdict, error);
    }

    return options !== null && remainingCents(options) <= 0 ? { kind: 'state_changed' } : failed(error);
  }

  return { kind: 'failed', code: resolveErrorCode(error) };
}
