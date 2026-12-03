'use client';

import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { ALL_BOARD_BILL_KEYS, resolveBoardBillQueryKeys } from '@/components/board/realtime/board-bill-keys';
import { parseBoardTimestamp } from '@/components/board/board-time';
import { formatClockTime } from '@/helpers/clock-time';
import { useBoardPayment } from '@/providers/board-payment';
import { useBoardSession } from '@/providers/board-session';
import { boardMovementQueryKey } from '@/services/board-movement';
import { resolveErrorCode } from '@/services/http-error-code';
import {
  boardChargeQueryKey,
  cancelBoardCharge,
  classifyCancelFailure,
  createBoardCharge,
  isChargeKeyReusable,
  isIdempotencyInFlight,
  isTerminalChargeStatus,
  readRetryAfterMs,
  toCachedCharge,
} from '@/services/board-charge';
import {
  boardPaymentOptionsQueryKey,
  fetchBoardPaymentOptions,
  remainingCents,
} from '@/services/board-payment-options';
import type {
  BoardCharge,
  BoardPaymentOptions,
  Cents,
  ChargeInstrument,
  CreatedBoardCharge,
  PaymentChannel,
  SplitMode,
} from '@/types/board-payment';
import {
  applyChargeStatus,
  closeView as closeAttemptView,
  openView as openAttemptView,
  settleResume,
  startAttempt,
  type ChargeAttempt,
} from './charge-attempt';
import { classifyReadFailure, isMovementGoneFailure } from './charge-failure';
import { chargeFailureCopy } from './charge-failure-copy';
import { nextIdempotencyKey, readInstrumentToken, withOutcome, type IdempotencyRecord } from './charge-idempotency';
import { chargeMessages } from './charge-messages';
import { forgetChargeRecord, rememberChargeRecord } from './charge-record';
import { resolveCreateFailure } from './create-failure';
import { usePaymentToast } from './payment-toast';
import { useBoardChargeEvents } from './use-board-charge-events';
import { useBoardChargeQuery } from './use-board-charge-query';
import { useChargeSafetyNet } from './use-charge-safety-net';
import { useRecheckMovement } from './use-recheck-movement';
import { useResumeCharge } from './use-resume-charge';

export type AmountResolution = { ok: true; amount: Cents; split_mode: SplitMode } | { ok: false };

export interface StartChargeInput {
  channel: PaymentChannel;
  instrument: ChargeInstrument;
  person: string;
  /** O valor que o CTA mostrava. Se o saldo relido der outro, a cobrança não sai (RN-01). */
  shownAmount: Cents | null;
  /** O valor de agora contra o saldo relido: a escolha do cliente resolvida de novo. */
  resolve: (options: BoardPaymentOptions) => AmountResolution;
  /** Se a releitura ainda tem forma pagável: regra da tela de opções, emprestada por quem chama. */
  hasPayableMethod: (options: BoardPaymentOptions) => boolean;
}

export type StartChargeResult =
  | { kind: 'created' }
  | { kind: 'invalid' }
  | { kind: 'balance_changed'; remaining: Cents; isAmountInvalid?: boolean }
  | { kind: 'failed'; code: string | null; message?: string }
  | { kind: 'throttled' }
  /** A releitura mostrou a mesa encerrada: o portão da sessão troca a tela, e não há toast. */
  | { kind: 'table_gone' }
  /** A releitura da conta mudou o estado (paga, sem forma pagável): a tela já virou o que cabe, e não há toast. */
  | { kind: 'state_changed' }
  /** O cartão retido não cabe mais no saldo: foi descartado, e a tentativa anterior não pode mais ser repetida. */
  | { kind: 'held_unavailable' }
  /** Sem rede: nada foi tentado, e a tela diz que o pagamento pelo app precisa dela. */
  | { kind: 'offline' }
  /** Outra criação em voo, ou uma tentativa pendente de pé: nada foi tentado, e a tela não avisa de falha. */
  | { kind: 'ignored' };

/** O conteúdo inteiro da tentativa sem resposta: o retry reenvia exatamente este, com a mesma chave. */
export interface UnresolvedCard {
  token: string;
  brand: string;
  person: string;
  amount: Cents;
  split_mode: SplitMode;
}

export interface BoardChargeValue {
  attempt: ChargeAttempt | null;
  charge: BoardCharge | undefined;
  /** A leitura da cobrança está em andamento (o motivo da recusa, o código do Pix). */
  isReading: boolean;
  /** As leituras com teto acabaram sem o código do Pix: a tela deixa de dizer que está gerando. */
  isCodeExhausted: boolean;
  isCreating: boolean;
  isCanceling: boolean;
  /** A leitura da cobrança pendente falhou (rede, 5xx): a espera continua, e a tela diz que não atualizou. */
  isReadFailed: boolean;
  start: (input: StartChargeInput) => Promise<StartChargeResult>;
  cancel: () => Promise<void>;
  /**
   * O cartão da última criação que ficou sem resposta que conte: a cobrança pode ter nascido, e repetir exige a mesma
   * chave e o mesmo token. Vive aqui, e não no passo, para sobreviver a fechar o passo e a girar o tablet.
   */
  unresolvedCard: UnresolvedCard | null;
  discardUnresolvedCard: () => void;
  retryCode: () => void;
  /** Lê a cobrança de novo, para o "Tentar de novo" da leitura que falhou. */
  retryRead: () => void;
  openView: () => void;
  closeView: () => void;
  /** Encerra a tentativa e limpa o que ela guardou. */
  dismiss: () => void;
}

const BoardChargeContext = createContext<BoardChargeValue | null>(null);

function sleep(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

/** O retido vale contra o saldo pelo que ele é, e não pela escolha de agora: o retry reenvia exatamente aquele conteúdo. */
function resolveHeld(held: UnresolvedCard, options: BoardPaymentOptions): AmountResolution {
  return held.amount > 0 && held.amount <= remainingCents(options)
    ? { ok: true, amount: held.amount, split_mode: held.split_mode }
    : { ok: false };
}

/**
 * A tentativa de cobrança deste aparelho, uma por vez, em memória. O que sobrevive ao reload é o registro do
 * `sessionStorage` (`charge-record.ts`), que o boot lê e a leitura da cobrança confirma. O `cancel_token` não entra no
 * cache. Mora acima das rotas: navegar e girar o tablet não a perdem.
 */
export function BoardChargeProvider({ children }: PropsWithChildren): React.ReactElement {
  const session = useBoardSession();
  const queryClient = useQueryClient();
  const { showAfterRender: showToast, dismiss: dismissToast } = usePaymentToast();
  const { resetAmount } = useBoardPayment();
  const movementId = session.status === 'ready' ? session.sessionId : null;
  const [stored, setStored] = useState<ChargeAttempt | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const attemptRef = useRef<ChargeAttempt | null>(null);
  const createErrorRef = useRef<unknown>(null);
  // a chave é por canal: o retry do cartão sem resposta repete a dele, e o Pix do lado não a consome
  const keyRef = useRef<Partial<Record<PaymentChannel, IdempotencyRecord>>>({});
  const [unresolvedCard, setUnresolvedCardState] = useState<UnresolvedCard | null>(null);
  const unresolvedCardRef = useRef<UnresolvedCard | null>(null);
  const setUnresolvedCard = useCallback((card: UnresolvedCard | null) => {
    unresolvedCardRef.current = card;
    setUnresolvedCardState(card);
  }, []);
  const isCreatingRef = useRef(false);
  const isCancelingRef = useRef(false);
  const attempt = stored !== null && stored.movementId === movementId ? stored : null;

  // O toast da fase que acabou (e o da tentativa que sai) não pode cobrir o pé da fase nova. É síncrono, aqui, e não num
  // efeito: o efeito passivo pode rodar depois do `setTimeout(0)` do toast que o próprio desfecho mostra, e o apagaria.
  const commit = useCallback(
    (next: ChargeAttempt | null) => {
      const previous = attemptRef.current;
      const hasPhaseChanged =
        (previous === null) !== (next === null) ||
        (previous !== null &&
          next !== null &&
          (previous.chargeId !== next.chargeId || previous.status !== next.status));

      if (hasPhaseChanged) {
        dismissToast();
      }

      attemptRef.current = next;
      setStored(next);
    },
    [dismissToast]
  );

  useEffect(() => {
    keyRef.current = {};
    setUnresolvedCard(null);
  }, [movementId, setUnresolvedCard]);

  useEffect(() => {
    if (attemptRef.current !== null && attemptRef.current.movementId !== movementId) {
      commit(null);
    }
  }, [movementId, commit]);

  const getAttempt = useCallback(() => attemptRef.current, []);

  useResumeCharge({ getAttempt, commit });

  const query = useBoardChargeQuery(attempt);
  const charge = attempt === null ? undefined : query.data;
  const { refetch } = query;

  const read = useCallback(() => refetch({ cancelRefetch: false }), [refetch]);

  // a tentativa retomada sem o objeto da cobrança ainda não sabe o que espera: o código e a expiração só têm sentido depois da leitura
  const isAwaitingFirstRead = attempt?.isResumed === true && charge === undefined;

  useRecheckMovement(movementId, attempt !== null && !isTerminalChargeStatus(attempt.status));

  const { isCodeExhausted } = useChargeSafetyNet({
    chargeId: attempt?.chargeId ?? null,
    isPending: attempt?.status === 'pending' && !isAwaitingFirstRead,
    hasCode: charge?.pix !== undefined,
    expiresAt: charge?.expires_at ?? null,
    read,
  });

  const dismiss = useCallback(() => {
    const previous = attemptRef.current;

    if (previous === null) {
      return;
    }

    commit(null);
    forgetChargeRecord(previous.movementId, previous.chargeId);
    queryClient.removeQueries({ queryKey: boardChargeQueryKey(previous.movementId, previous.chargeId) });
    void queryClient.invalidateQueries({ queryKey: boardPaymentOptionsQueryKey(previous.movementId) });
  }, [commit, queryClient]);

  const applyStatus = useCallback(
    (status: string) => {
      const previous = attemptRef.current;

      if (previous === null) {
        return;
      }

      const next = applyChargeStatus(previous, status, Date.now());

      if (next === previous) {
        return;
      }

      if (next.status === 'canceled') {
        dismiss();
        showToast({ message: chargeMessages.canceledByServer, variant: 'info' });

        return;
      }

      if (isTerminalChargeStatus(next.status)) {
        forgetChargeRecord(next.movementId, next.chargeId);
      }

      commit(next);

      if (next.status === 'paid') {
        for (const queryKey of resolveBoardBillQueryKeys(next.movementId, ALL_BOARD_BILL_KEYS)) {
          void queryClient.invalidateQueries({ queryKey });
        }

        resetAmount();

        return;
      }

      void queryClient.invalidateQueries({ queryKey: boardPaymentOptionsQueryKey(next.movementId) });
    },
    [commit, dismiss, queryClient, resetAmount, showToast]
  );

  const chargeStatus = charge?.status;

  useEffect(() => {
    if (chargeStatus === undefined) {
      return;
    }

    applyStatus(chargeStatus);

    const current = attemptRef.current;

    if (current !== null && current.isResumed && !isTerminalChargeStatus(current.status)) {
      commit(settleResume(current));
    }
  }, [chargeStatus, applyStatus, commit]);

  const readError = query.isError ? query.error : null;
  const isReadNotFound = readError !== null && classifyReadFailure(readError) === 'not_found';

  // o 404 da leitura é "não existe para esta mesa": a tentativa pendente sai. Na retomada a pessoa não esperava nada, e
  // o toast só explicaria um pagamento que ela nem sabia que estava lá.
  useEffect(() => {
    const current = attemptRef.current;

    if (!isReadNotFound || current === null || isTerminalChargeStatus(current.status)) {
      return;
    }

    if (isMovementGoneFailure(readError)) {
      void queryClient.invalidateQueries({ queryKey: boardMovementQueryKey(current.movementId) });
    }

    dismiss();

    if (!current.isResumed) {
      showToast({ message: chargeFailureCopy.chargeNotFound, variant: 'warning' });
    }
  }, [isReadNotFound, readError, dismiss, queryClient, showToast]);

  const isReadFailed = readError !== null && !isReadNotFound && attempt?.status === 'pending';

  useBoardChargeEvents({
    movementId,
    getAttempt: () => attemptRef.current,
    hasCode: () => queryClient.getQueryData<BoardCharge>(currentChargeKey())?.pix !== undefined,
    applyStatus,
    read: () => void read(),
  });

  function currentChargeKey(): readonly ['board-charge', string, string] {
    const current = attemptRef.current;

    return boardChargeQueryKey(current?.movementId ?? '', current?.chargeId ?? '');
  }

  const postCharge = useCallback(
    async (
      id: string,
      input: StartChargeInput,
      amount: Cents,
      splitMode: SplitMode
    ): Promise<CreatedBoardCharge | null> => {
      const content = {
        amount,
        split_mode: splitMode,
        person: input.person,
        channel: input.channel,
        token: readInstrumentToken(input.instrument),
      };
      const record = nextIdempotencyKey(keyRef.current[input.channel] ?? null, content);

      keyRef.current[input.channel] = record;

      const body = { amount, split_mode: splitMode, person: input.person, instrument: input.instrument };
      let lastError: unknown = null;

      // o 409 em voo repete uma vez, com a mesma chave, depois do `Retry-After`
      for (let tryNumber = 0; tryNumber < 2; tryNumber += 1) {
        try {
          const created = await createBoardCharge(id, body, record.key);

          keyRef.current[input.channel] = withOutcome(record, 'settled');
          if (input.channel === 'card') {
            setUnresolvedCard(null);
          }

          return created;
        } catch (error) {
          lastError = error;

          if (tryNumber === 0 && isIdempotencyInFlight(error)) {
            await sleep(readRetryAfterMs(error));
            continue;
          }

          break;
        }
      }

      const isUnresolved = isChargeKeyReusable(lastError);

      keyRef.current[input.channel] = withOutcome(record, isUnresolved ? 'unresolved' : 'settled');
      createErrorRef.current = lastError;

      if (input.channel === 'card' && input.instrument.kind === 'card') {
        setUnresolvedCard(
          isUnresolved
            ? {
                token: input.instrument.token,
                brand: input.instrument.brand,
                person: input.person,
                amount,
                split_mode: splitMode,
              }
            : null
        );
      }

      return null;
    },
    [setUnresolvedCard]
  );

  const discardUnresolvedCard = useCallback(() => {
    const record = keyRef.current.card;

    if (record !== undefined) {
      keyRef.current.card = withOutcome(record, 'settled');
    }

    setUnresolvedCard(null);
  }, [setUnresolvedCard]);

  const start = useCallback(
    async (input: StartChargeInput): Promise<StartChargeResult> => {
      const previous = attemptRef.current;

      // uma tentativa terminal (recusada, expirada) é substituída pela nova; a pendente nunca, o CTA nem existe com ela
      // offline a releitura e o `POST` nasceriam pausados e disparariam quando a rede voltasse, com o cliente já longe
      if (!onlineManager.isOnline()) {
        return { kind: 'offline' };
      }

      if (
        movementId === null ||
        isCreatingRef.current ||
        (previous !== null && !isTerminalChargeStatus(previous.status))
      ) {
        return { kind: 'ignored' };
      }

      isCreatingRef.current = true;
      setIsCreating(true);

      try {
        let fresh: BoardPaymentOptions;

        try {
          fresh = await queryClient.fetchQuery({
            queryKey: boardPaymentOptionsQueryKey(movementId),
            queryFn: () => fetchBoardPaymentOptions(movementId),
            staleTime: 0,
            networkMode: 'always',
          });
        } catch (error) {
          return { kind: 'failed', code: resolveErrorCode(error) };
        }

        const held = input.channel === 'card' ? unresolvedCardRef.current : null;
        let created: CreatedBoardCharge | null;
        // o que foi mandado, para o registro do storage e para a releitura que resolve a recusa: o retido traz o dele
        let sentAmount: Cents;
        let sentSplitMode: SplitMode;

        if (held !== null) {
          // o retry é a tentativa anterior, por construção: o conteúdo e o cartão são os dela, e o que vale contra o saldo
          // é ele, e não a escolha de agora
          if (!resolveHeld(held, fresh).ok) {
            discardUnresolvedCard();

            return { kind: 'held_unavailable' };
          }

          sentAmount = held.amount;
          sentSplitMode = held.split_mode;
          created = await postCharge(
            movementId,
            {
              ...input,
              person: held.person,
              instrument: {
                kind: 'card',
                channel: 'card',
                token: held.token,
                brand: held.brand,
              },
            },
            held.amount,
            held.split_mode
          );
        } else {
          const resolved = input.resolve(fresh);

          if (!resolved.ok) {
            return { kind: 'invalid' };
          }

          if (input.shownAmount !== null && resolved.amount !== input.shownAmount) {
            return { kind: 'balance_changed', remaining: remainingCents(fresh) };
          }

          sentAmount = resolved.amount;
          sentSplitMode = resolved.split_mode;
          created = await postCharge(movementId, input, resolved.amount, resolved.split_mode);
        }

        if (created === null) {
          return await resolveCreateFailure({
            error: createErrorRef.current,
            queryClient,
            movementId,
            sentAmount,
            // a recusa de negócio de um retry retido é relida contra o retido; a escolha de agora daria um "A conta mudou" falso
            resolve: held === null ? input.resolve : options => resolveHeld(held, options),
            hasPayableMethod: input.hasPayableMethod,
          });
        }

        rememberChargeRecord(movementId, {
          v: 1,
          charge_id: created.id,
          cancel_token: created.cancel_token,
          channel: input.channel,
          split_mode: sentSplitMode,
          created_at: Date.now(),
        });

        if (previous !== null) {
          queryClient.removeQueries({ queryKey: boardChargeQueryKey(previous.movementId, previous.chargeId) });
        }

        queryClient.setQueryData(boardChargeQueryKey(movementId, created.id), toCachedCharge(created));
        if (input.channel !== 'card') {
          discardUnresolvedCard();
        }

        commit(
          startAttempt({
            movementId,
            chargeId: created.id,
            channel: input.channel,
            cancelToken: created.cancel_token,
            person: input.person,
            now: Date.now(),
          })
        );
        applyStatus(created.status);

        return { kind: 'created' };
      } finally {
        isCreatingRef.current = false;
        setIsCreating(false);
      }
    },
    [movementId, queryClient, postCharge, commit, applyStatus, discardUnresolvedCard]
  );

  // a resposta do cancelamento chega depois: a tentativa pode ter terminado (ou sido trocada) enquanto o pedido voava
  const isStillPending = useCallback((chargeId: string): boolean => {
    const latest = attemptRef.current;

    return latest !== null && latest.chargeId === chargeId && !isTerminalChargeStatus(latest.status);
  }, []);

  const cancelRef = useRef<() => Promise<void>>(() => Promise.resolve());

  const cancel = useCallback(async (): Promise<void> => {
    const current = attemptRef.current;

    if (current === null || isCancelingRef.current) {
      return;
    }

    const cached = queryClient.getQueryData<BoardCharge>(boardChargeQueryKey(current.movementId, current.chargeId));
    const expiresMs = parseBoardTimestamp(cached?.expires_at ?? null);
    const validUntil = expiresMs === null ? null : formatClockTime(expiresMs);

    // recusada ou expirada já está encerrada: não há o que cancelar, e pedir seria uma requisição à toa
    if (isTerminalChargeStatus(current.status)) {
      dismiss();

      return;
    }

    if (current.cancelToken === null) {
      dismiss();
      showToast({
        message: chargeMessages.notCanceled(validUntil, current.channel),
        variant: 'warning',
      });

      return;
    }

    isCancelingRef.current = true;
    setIsCanceling(true);

    try {
      await cancelBoardCharge(current.movementId, current.chargeId, current.cancelToken);

      if (isStillPending(current.chargeId)) {
        dismiss();
      }
    } catch (error) {
      const failure = classifyCancelFailure(error);

      if (failure === 'already_paid') {
        if (attemptRef.current?.chargeId === current.chargeId) {
          applyStatus('paid');
          void read();
        }
      } else if (!isStillPending(current.chargeId)) {
        // terminal é final: o `paid` (ou a recusa) que chegou com o pedido em voo vale mais que a resposta dele
        return;
      } else if (failure === 'rejected') {
        dismiss();
        showToast({
          message: chargeMessages.notCanceled(validUntil, current.channel),
          variant: 'warning',
        });
      } else if (failure === 'not_found') {
        dismiss();
      } else {
        showToast({
          message: chargeMessages.cancelFailed(current.channel),
          variant: 'error',
          action: { label: chargeMessages.retry, onClick: () => void cancelRef.current() },
        });
      }
    } finally {
      isCancelingRef.current = false;
      setIsCanceling(false);
    }
  }, [applyStatus, dismiss, isStillPending, queryClient, read, showToast]);

  useEffect(() => {
    cancelRef.current = cancel;
  }, [cancel]);

  const openView = useCallback(() => {
    const previous = attemptRef.current;

    if (previous !== null) {
      commit(openAttemptView(previous));
    }
  }, [commit]);

  const closeView = useCallback(() => {
    const previous = attemptRef.current;

    if (previous !== null) {
      commit(closeAttemptView(previous));
    }
  }, [commit]);

  const retryCode = useCallback(() => {
    void read();
  }, [read]);

  const value = useMemo<BoardChargeValue>(
    () => ({
      attempt,
      charge,
      isReading: query.isFetching,
      isCodeExhausted,
      isCreating,
      isCanceling,
      isReadFailed,
      start,
      cancel,
      unresolvedCard,
      discardUnresolvedCard,
      retryCode,
      retryRead: retryCode,
      openView,
      closeView,
      dismiss,
    }),
    [
      attempt,
      charge,
      query.isFetching,
      isCodeExhausted,
      isCreating,
      isCanceling,
      isReadFailed,
      start,
      cancel,
      unresolvedCard,
      discardUnresolvedCard,
      retryCode,
      openView,
      closeView,
      dismiss,
    ]
  );

  return <BoardChargeContext.Provider value={value}>{children}</BoardChargeContext.Provider>;
}

export function useBoardCharge(): BoardChargeValue {
  const value = useContext(BoardChargeContext);

  if (!value) {
    throw new Error('useBoardCharge precisa estar dentro de BoardChargeProvider');
  }

  return value;
}

export function isChargeTerminal(attempt: ChargeAttempt | null): boolean {
  return attempt !== null && isTerminalChargeStatus(attempt.status);
}
