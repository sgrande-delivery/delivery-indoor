'use client';

import { useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BOARD_PAYMENT_ROUTE, BOARD_ROUTE } from '@/routes/app-routes';

let pendingAfterLeave: (() => void) | null = null;

/** Chamado pelo `PaymentStepHost`, que sobrevive à troca de rota: roda o que ficou esperando a página de pagamento sair. */
export function flushPendingLeave(): void {
  const pending = pendingAfterLeave;

  pendingAfterLeave = null;
  pending?.();
}

/**
 * Volta para a conta e só depois deixa a tentativa terminar: encerrá-la antes faria a página de pagamento piscar o
 * formulário no intervalo entre a resposta e a troca de rota.
 */
export function useLeaveToBoard(): (afterLeave: () => void) => void {
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(
    (afterLeave: () => void) => {
      if (pathname === BOARD_PAYMENT_ROUTE) {
        pendingAfterLeave = afterLeave;
      } else {
        afterLeave();
      }

      router.replace(BOARD_ROUTE);
    },
    [pathname, router]
  );
}
