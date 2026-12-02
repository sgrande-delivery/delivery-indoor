'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { BOARD_PAYMENT_ROUTE } from '@/routes/app-routes';
import { useBoardSession } from '@/providers/board-session';
import { resumeAttempt, type ChargeAttempt } from './charge-attempt';
import { forgetChargeRecord, forgetOtherChargeRecords, readChargeRecord } from './charge-record';

export interface ResumeChargeInput {
  getAttempt: () => ChargeAttempt | null;
  commit: (next: ChargeAttempt | null) => void;
}

/**
 * O boot da tentativa, depois da hidratação e com a mesa `ready`: o `sessionStorage` não existe no servidor, e ler antes
 * montaria a tentativa de uma movimentação que a URL já trocou. O registro só diz que este aparelho criou a cobrança, e
 * a leitura da cobrança (no provider) decide o que a tela mostra.
 */
export function useResumeCharge({ getAttempt, commit }: ResumeChargeInput): void {
  const session = useBoardSession();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const entryId = session.sessionId;
  const movementId = session.status === 'ready' ? session.sessionId : null;
  const goneId = session.reason === 'not-found' || session.reason === 'closed' ? session.sessionId : null;

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // a URL vence: um QR novo é outra mesa, e o registro das outras movimentações sai já no boot
  useEffect(() => {
    if (entryId !== null) {
      forgetOtherChargeRecords(entryId);
    }
  }, [entryId]);

  // mesa liberada, fechada ou inexistente: a conta dessa movimentação não é mais desta aba
  useEffect(() => {
    if (goneId !== null) {
      forgetChargeRecord(goneId);
    }
  }, [goneId]);

  useEffect(() => {
    if (movementId === null || getAttempt() !== null) {
      return;
    }

    const record = readChargeRecord(movementId);

    if (record !== null) {
      commit(resumeAttempt(movementId, record, pathnameRef.current === BOARD_PAYMENT_ROUTE));
    }
  }, [movementId, getAttempt, commit]);
}
