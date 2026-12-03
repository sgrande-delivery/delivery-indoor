'use client';

import React, { useCallback, useRef, useState } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import PersonNameDialog from '@/components/person/PersonNameDialog';
import { tabletShellMediaQuery } from '@/components/shell/shell-metrics';
import { usePerson } from '@/providers/person';

export interface PayerName {
  /** O nome de quem paga, ou `null` se a pessoa fechou o diálogo sem confirmar. */
  ensureName: () => Promise<string | null>;
  dialog: React.ReactNode;
}

/**
 * O nome de quem paga. No celular é o da sacola, pedido e gravado se faltar: o aparelho é da pessoa. No
 * tablet é pedido a cada pagamento, com o campo vazio, e não é gravado: o nome salvo é de quem pediu por último, e o
 * pagamento sairia no nome de outra pessoa (RN-05).
 */
export function usePayerName(confirmLabel: string): PayerName {
  const { person, setPerson } = usePerson();
  const isTablet = useMediaQuery(tabletShellMediaQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [isSharedDevice, setIsSharedDevice] = useState(false);
  const resolverRef = useRef<((name: string | null) => void) | null>(null);

  const settle = useCallback((name: string | null) => {
    resolverRef.current?.(name);
    resolverRef.current = null;
    setIsOpen(false);
  }, []);

  const ensureName = useCallback((): Promise<string | null> => {
    if (!isTablet && typeof person === 'string') {
      return Promise.resolve(person);
    }

    resolverRef.current?.(null);
    setIsSharedDevice(isTablet);
    setIsOpen(true);

    return new Promise(resolve => {
      resolverRef.current = resolve;
    });
  }, [isTablet, person]);

  function handleConfirm(name: string): void {
    settle(isSharedDevice ? name : setPerson(name));
  }

  const dialog = (
    <PersonNameDialog
      mode="pay"
      confirmLabel={confirmLabel}
      isSharedDevice={isSharedDevice}
      open={isOpen}
      initialName={isSharedDevice ? null : (person ?? null)}
      onConfirm={handleConfirm}
      onClose={() => settle(null)}
    />
  );

  return { ensureName, dialog };
}
