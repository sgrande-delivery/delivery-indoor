import { BOARD_SESSION_TOKEN_STORAGE_KEY, BoardSessionTokenEntry } from './board-session-token';

const STORAGE_KEY = 'indoor:board-session';

function isTokenEntry(value: unknown): value is BoardSessionTokenEntry {
  return (
    typeof value === 'object' &&
    value !== null &&
    'session' in value &&
    'token' in value &&
    typeof value.session === 'string' &&
    typeof value.token === 'string'
  );
}

function readStoredTokenEntry(): BoardSessionTokenEntry | null {
  try {
    const raw = window.sessionStorage.getItem(BOARD_SESSION_TOKEN_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    return isTokenEntry(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** O token da movimentação `sessionId`, se a entrada desta aba trouxe um para ela. Só roda no cliente. */
export function readEntryToken(sessionId: string): string | null {
  // A memória só existe se esta carga trouxe o fragmento, então é a mais fresca.
  const match = [window.__indoorBoardSessionToken ?? null, readStoredTokenEntry()].find(
    entry => entry?.session === sessionId
  );

  return match ? match.token : null;
}

function readStored(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/** O `session` da URL vence o guardado: QR novo é movimentação nova. Só roda no cliente. */
export function readEntrySession(): string | null {
  const fromUrl = new URLSearchParams(window.location.search).get('session');

  return fromUrl || readStored();
}

export function rememberSession(id: string): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, id);
  } catch {
    // sem storage (navegação privada, quiosque), vale só a URL
  }
}

export function forgetSession(id: string): void {
  if (window.__indoorBoardSessionToken?.session === id) {
    delete window.__indoorBoardSessionToken;
  }

  try {
    if (readStoredTokenEntry()?.session === id) {
      window.sessionStorage.removeItem(BOARD_SESSION_TOKEN_STORAGE_KEY);
    }

    if (window.sessionStorage.getItem(STORAGE_KEY) === id) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // sem storage, não há o que remover
  }
}
