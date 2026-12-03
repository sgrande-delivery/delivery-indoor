'use client';

import { useEffect } from 'react';
import { focusManager, useQueryClient } from '@tanstack/react-query';
import { boardMovementQueryKey } from '@/services/board-movement';

/**
 * Com uma cobrança em curso, a movimentação também é relida ao voltar o foco. O PDV libera a mesa sem avisar a sala
 * dela (o `board.session_completed` vai só para a do restaurante), e o aparelho só descobre relendo: sem isto a espera
 * segue de pé numa mesa que já fechou. A reconexão do socket não entra, porque a conta já a relê pelo batcher.
 * Dispara só pelo foco, nunca pelo resultado da leitura, e `cancelRefetch: false` aproveita a leitura que já está em voo.
 */
export function useRecheckMovement(movementId: string | null, isActive: boolean): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (movementId === null || !isActive) {
      return undefined;
    }

    function recheck(): void {
      if (movementId !== null) {
        void queryClient.invalidateQueries({ queryKey: boardMovementQueryKey(movementId) }, { cancelRefetch: false });
      }
    }

    const unsubscribe = focusManager.subscribe(isFocused => {
      if (isFocused) {
        recheck();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [movementId, isActive, queryClient]);
}
