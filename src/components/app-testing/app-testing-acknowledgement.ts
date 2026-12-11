'use client';

import { useMemo, useSyncExternalStore } from 'react';

const STORAGE_KEY_PREFIX = 'app_testing_acknowledged';
const ACKNOWLEDGED_VALUE = '1';

const listeners = new Set<() => void>();

// `localStorage` lança no Safari privado: sem a memória de sessão, um `setItem` que falha deixaria o aviso aberto
// para sempre, porque `open` deriva da flag. Por chave, para dispensar a mesa A não dispensar a mesa B na mesma aba.
const sessionAcknowledged = new Set<string>();

export function appTestingAcknowledgementKey(sessionId: string | null): string {
  return sessionId ? `${STORAGE_KEY_PREFIX}:${sessionId}` : STORAGE_KEY_PREFIX;
}

function readStored(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === ACKNOWLEDGED_VALUE;
  } catch {
    return false;
  }
}

function writeStored(key: string): void {
  try {
    window.localStorage.setItem(key, ACKNOWLEDGED_VALUE);
  } catch {
    return;
  }
}

function subscribeTo(key: string): (listener: () => void) => () => void {
  return listener => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === key) {
        listener();
      }
    };

    listeners.add(listener);
    window.addEventListener('storage', handleStorage);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorage);
    };
  };
}

// O servidor não sabe o que o aparelho já viu: "já reconhecido" evita HTML que nasça com o aviso aberto.
function getServerSnapshot(): boolean {
  return true;
}

function acknowledge(key: string): void {
  sessionAcknowledged.add(key);
  writeStored(key);
  // O evento `storage` só chega nas outras abas; a própria aba avisa os assinantes na mão.
  listeners.forEach(listener => listener());
}

export function useAppTestingAcknowledged(key: string): [boolean, () => void] {
  const subscribe = useMemo(() => subscribeTo(key), [key]);
  const acknowledged = useSyncExternalStore(
    subscribe,
    () => sessionAcknowledged.has(key) || readStored(key),
    getServerSnapshot
  );

  return [acknowledged, () => acknowledge(key)];
}
