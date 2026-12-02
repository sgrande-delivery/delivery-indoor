'use client';

import { useEffect, useRef, useState } from 'react';
import { parseBoardTimestamp } from '@/components/board/board-time';

/** Espera por dado, não por estado: enquanto o 201 veio sem o código do Pix, 2, 4, 8 e 16 s entre as leituras, e para. */
const CODE_READ_DELAYS_MS: readonly number[] = [2000, 4000, 8000, 16000];
/** A contagem em zero relê, e de novo depois de 5, 15 e 30 s. A tela não declara expirado: quem decide é o servidor. */
const EXPIRY_READ_OFFSETS_MS: readonly number[] = [0, 5000, 15000, 30000];

export interface ChargeSafetyNetInput {
  chargeId: string | null;
  isPending: boolean;
  hasCode: boolean;
  expiresAt: string | null;
  read: () => Promise<unknown>;
}

interface CodeReads {
  chargeId: string;
  count: number;
}

/** As leituras com teto que cobrem o que o socket não entrega (RN-09). Devolve se as do código já se esgotaram. */
export function useChargeSafetyNet({ chargeId, isPending, hasCode, expiresAt, read }: ChargeSafetyNetInput): {
  isCodeExhausted: boolean;
} {
  const readRef = useRef(read);
  const [codeReads, setCodeReads] = useState<CodeReads | null>(null);
  const count = codeReads !== null && codeReads.chargeId === chargeId ? codeReads.count : 0;
  const isWaitingForCode = chargeId !== null && isPending && !hasCode;

  useEffect(() => {
    readRef.current = read;
  }, [read]);

  useEffect(() => {
    if (chargeId === null || !isWaitingForCode || count >= CODE_READ_DELAYS_MS.length) {
      return undefined;
    }

    const timer = setTimeout(() => {
      void readRef.current().finally(() => setCodeReads({ chargeId, count: count + 1 }));
    }, CODE_READ_DELAYS_MS[count]);

    return () => clearTimeout(timer);
  }, [chargeId, isWaitingForCode, count]);

  useEffect(() => {
    const expiresMs = parseBoardTimestamp(expiresAt);

    if (chargeId === null || !isPending || expiresMs === null) {
      return undefined;
    }

    const untilExpiry = Math.max(0, expiresMs - Date.now());
    const timers = EXPIRY_READ_OFFSETS_MS.map(offset =>
      setTimeout(() => {
        void readRef.current();
      }, untilExpiry + offset)
    );

    return () => timers.forEach(clearTimeout);
  }, [chargeId, isPending, expiresAt]);

  return { isCodeExhausted: isWaitingForCode && count >= CODE_READ_DELAYS_MS.length };
}
