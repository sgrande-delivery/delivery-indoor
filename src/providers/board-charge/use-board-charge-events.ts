'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ALL_BOARD_BILL_KEYS, resolveBoardBillQueryKeys } from '@/components/board/realtime/board-bill-keys';
import { useBoardSocket } from '@/hooks/use-board-socket';
import { boardPaymentOptionsQueryKey } from '@/services/board-payment-options';
import { isBoardChargeUpdatedPayload, isTerminalChargeStatus } from '@/services/board-charge';
import type { ChargeAttempt } from './charge-attempt';

const CHARGE_UPDATED_EVENT = 'board.charge_updated';
const MAX_REMEMBERED = 200;

export interface BoardChargeEventsInput {
  movementId: string | null;
  getAttempt: () => ChargeAttempt | null;
  hasCode: () => boolean;
  applyStatus: (status: string) => void;
  read: () => void;
}

/**
 * O `board.charge_updated`, sala da movimentação, pelo contrato de consumidor do `useBoardSocket()`: a inscrição na sala
 * é do `BoardRealtime`, e aqui só há um `on` e um `off` pela mesma referência para o evento e para o `connect`.
 * O evento da conta que o PDV dispara não está em nenhum caminho daqui: ele não diz qual cobrança foi paga (RN-08).
 */
export function useBoardChargeEvents(input: BoardChargeEventsInput): void {
  const { socket } = useBoardSocket();
  const queryClient = useQueryClient();
  const { movementId } = input;
  const inputRef = useRef(input);
  const seenRef = useRef<Set<string>>(new Set());
  const terminalRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  useEffect(() => {
    seenRef.current = new Set();
    terminalRef.current = new Set();
  }, [movementId]);

  useEffect(() => {
    if (!socket || movementId === null) {
      return undefined;
    }

    function remember(set: Set<string>, entry: string): void {
      if (set.size >= MAX_REMEMBERED) {
        set.clear();
      }

      set.add(entry);
    }

    function invalidateBill(id: string): void {
      for (const queryKey of resolveBoardBillQueryKeys(id, ALL_BOARD_BILL_KEYS)) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    function handleChargeUpdated(payload: unknown): void {
      if (!isBoardChargeUpdatedPayload(payload) || movementId === null) {
        return;
      }

      const { status } = payload;
      const entry = `${payload.charge_id}:${status}`;
      const isTerminal = isTerminalChargeStatus(status);

      if (seenRef.current.has(entry) || (status === 'pending' && terminalRef.current.has(payload.charge_id))) {
        return;
      }

      remember(seenRef.current, entry);

      if (isTerminal) {
        remember(terminalRef.current, payload.charge_id);
      }

      const { getAttempt, hasCode, applyStatus, read } = inputRef.current;
      const attempt = getAttempt();

      if (attempt !== null && attempt.chargeId === payload.charge_id) {
        applyStatus(status);

        const isKnown = status === 'pending' || isTerminal;

        if ((status === 'pending' && !hasCode()) || status === 'refused' || !isKnown) {
          read();
        }

        return;
      }

      if (isTerminal) {
        invalidateBill(movementId);

        return;
      }

      void queryClient.invalidateQueries({ queryKey: boardPaymentOptionsQueryKey(movementId) });
    }

    function handleConnect(): void {
      const attempt = inputRef.current.getAttempt();

      if (attempt !== null && !isTerminalChargeStatus(attempt.status)) {
        inputRef.current.read();
      }
    }

    socket.on(CHARGE_UPDATED_EVENT, handleChargeUpdated);
    socket.on('connect', handleConnect);

    return () => {
      socket.off(CHARGE_UPDATED_EVENT, handleChargeUpdated);
      socket.off('connect', handleConnect);
    };
  }, [socket, movementId, queryClient]);
}
