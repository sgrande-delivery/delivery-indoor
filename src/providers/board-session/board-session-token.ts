// A chave e o tipo comuns ao leitor (cliente) e ao script de captura. O script mora em outro módulo
// para a string dele não entrar no bundle do cliente junto com o leitor.
export const BOARD_SESSION_TOKEN_STORAGE_KEY = 'indoor:board-session-token';

export type BoardSessionTokenEntry = { session: string; token: string };

declare global {
  interface Window {
    /** Cópia em memória, para quando não há sessionStorage. Só existe se esta carga trouxe o fragmento. */
    __indoorBoardSessionToken?: BoardSessionTokenEntry;
  }
}
