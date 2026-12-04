export const BOARD_SESSION_TOKEN_STORAGE_KEY = 'indoor:board-session-token';

type BoardSessionTokenEntry = { session: string; token: string };

declare global {
  interface Window {
    __indoorBoardSessionToken?: BoardSessionTokenEntry;
  }
}

function isEntry(value: unknown): value is BoardSessionTokenEntry {
  return (
    typeof value === 'object' &&
    value !== null &&
    'session' in value &&
    'token' in value &&
    typeof value.session === 'string' &&
    typeof value.token === 'string'
  );
}

function readStoredEntry(): BoardSessionTokenEntry | null {
  try {
    const raw = window.sessionStorage.getItem(BOARD_SESSION_TOKEN_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    return isEntry(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** O token da movimentação `session`, se a entrada desta aba trouxe um para ela. Só no cliente. */
export function readBoardSessionToken(session: string | null): string | null {
  if (!session) {
    return null;
  }

  // A memória só existe se esta carga trouxe o fragmento, então é a mais fresca.
  const match = [window.__indoorBoardSessionToken ?? null, readStoredEntry()].find(entry => entry?.session === session);

  return match ? match.token : null;
}
