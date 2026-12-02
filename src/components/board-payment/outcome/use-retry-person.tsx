'use client';

import React, { useCallback } from 'react';
import type { ChargeAttempt } from '@/providers/board-charge';
import { usePayerName } from '../use-payer-name';

export interface RetryPerson {
  /** O nome da tentativa, ou o pedido de novo quando ela foi retomada do storage e não o guardou; `null` se desistiu. */
  ensurePerson: () => Promise<string | null>;
  dialog: React.ReactNode;
}

/** Quem refaz a cobrança de uma tentativa terminal: o nome volta junto, ou é pedido (celular: o da sacola; tablet: vazio). */
export function useRetryPerson(attempt: ChargeAttempt, confirmLabel: string): RetryPerson {
  const payer = usePayerName(confirmLabel);
  const { person } = attempt;
  const { ensureName } = payer;

  const ensurePerson = useCallback(
    (): Promise<string | null> => (person === null ? ensureName() : Promise.resolve(person)),
    [person, ensureName]
  );

  return { ensurePerson, dialog: payer.dialog };
}
