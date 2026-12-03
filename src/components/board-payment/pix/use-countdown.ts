'use client';

import { useEffect, useState } from 'react';
import { parseBoardTimestamp } from '@/components/board/board-time';
import { useNow } from '@/hooks/use-now';

const TICK_MS = 1000;

export interface Countdown {
  /** `null` sem data, ou com data que o aparelho não lê: a pílula some, e a espera segue. */
  remainingMs: number | null;
}

/**
 * A contagem é cosmética (RN-06): chegar a zero não declara nada. Quem decide que o Pix expirou é a cobrança, relida
 * pela rede de segurança do provider. O resto é lido do relógio a cada render, e um aviso agendado no instante do
 * vencimento força o render que mostra o zero, sem esperar o próximo tique.
 */
export function useCountdown(expiresAt: string | null): Countdown {
  const expiresMs = parseBoardTimestamp(expiresAt);
  const [, setExpiredTick] = useState(0);

  useNow(TICK_MS, expiresMs !== null);

  useEffect(() => {
    if (expiresMs === null) {
      return undefined;
    }

    const untilExpiry = expiresMs - Date.now();

    if (untilExpiry <= 0) {
      return undefined;
    }

    const timer = setTimeout(() => setExpiredTick(tick => tick + 1), untilExpiry);

    return () => clearTimeout(timer);
  }, [expiresMs]);

  return { remainingMs: expiresMs === null ? null : Math.max(0, expiresMs - Date.now()) };
}
