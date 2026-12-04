// Sem dependências de UI e importado só pelo app/layout.tsx (server component):
// a string não pode entrar no bundle do cliente.
import { BOARD_SESSION_TOKEN_STORAGE_KEY } from './board-session-token';

const FRAGMENT_KEY = 'board_session_token';

/** Roda no <head>, antes do gtag: tira a credencial da URL e a guarda com a movimentação da entrada. */
export const captureBoardSessionTokenScript: string = `(function () {
  try {
    var location = window.location;
    if (location.hash.indexOf('${FRAGMENT_KEY}=') === -1) {
      return;
    }
    var fragment = new URLSearchParams(location.hash.slice(1));
    var token = fragment.get('${FRAGMENT_KEY}');
    fragment.delete('${FRAGMENT_KEY}');
    var rest = fragment.toString();
    var cleanHash = rest ? '#' + rest : '';
    window.history.replaceState(window.history.state, '', location.pathname + location.search + cleanHash);
    var session = new URLSearchParams(location.search).get('session');
    if (!token || !session) {
      return;
    }
    var entry = { session: session, token: token };
    window.__indoorBoardSessionToken = entry;
    try {
      window.sessionStorage.setItem('${BOARD_SESSION_TOKEN_STORAGE_KEY}', JSON.stringify(entry));
    } catch (error) {}
  } catch (error) {}
})();`;
