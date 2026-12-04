import { useEffect, useSyncExternalStore } from 'react';
import { SOCKET_APP } from 'src/constants/constants';
import { useSelector } from 'src/store/redux/selector';
import { readBoardSessionToken } from 'src/helpers/board-session-token';
import { SocketStore } from 'src/store/socket-store';

const store = new SocketStore(process.env.NEXT_PUBLIC_SOCKET!, 'board', SOCKET_APP);

export function useBoardSocket() {
  const restaurant = useSelector(state => state.restaurant);

  useEffect(() => {
    if (restaurant) {
      const session = new URLSearchParams(window.location.search).get('session');
      const token = readBoardSessionToken(session);

      if (!token && store.getSnapshot().socket === null) {
        console.warn('socket board: connecting without board_session_token');
      }

      store.connect(restaurant.uuid, token);
    }
  }, [restaurant]);

  return useSyncExternalStore(
    store.subscribe.bind(store),
    store.getSnapshot.bind(store),
    store.getSnapshot.bind(store)
  );
}
