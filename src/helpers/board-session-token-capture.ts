import { BOARD_SESSION_TOKEN_STORAGE_KEY } from './board-session-token';

const FRAGMENT_KEY = 'board_session_token';

// Só o _document importa este módulo, para a string não entrar no bundle do cliente.
export const captureBoardSessionTokenScript = `(function () {
  try {
    var location = window.location;
    if (location.hash.indexOf('${FRAGMENT_KEY}=') === -1) {
      return;
    }
    var fragment = new URLSearchParams(location.hash.slice(1));
    var token = fragment.get('${FRAGMENT_KEY}');
    fragment.delete('${FRAGMENT_KEY}');
    var rest = fragment.toString();
    window.history.replaceState(window.history.state, '', location.pathname + location.search + (rest ? '#' + rest : ''));
    var session = new URLSearchParams(location.search).get('session');
    if (!token || !session) {
      return;
    }
    var entry = { session: session, token: token };
    window.__indoorBoardSessionToken = entry;
    try { window.sessionStorage.setItem('${BOARD_SESSION_TOKEN_STORAGE_KEY}', JSON.stringify(entry)); } catch (e) {}
  } catch (e) {}
})();`;
