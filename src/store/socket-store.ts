import { io, Socket } from 'socket.io-client';

type SocketSnapshot = {
  socket: Socket | null;
  isConnected: boolean;
};

type SocketListener = () => void;

type Auth = { [key: string]: string };

export class SocketStore {
  private socket: Socket | null = null;
  private isConnected = false;
  private listeners = new Set<SocketListener>();
  private auth: Auth | undefined;

  private snapshot: SocketSnapshot = {
    socket: this.socket,
    isConnected: this.isConnected,
  };

  constructor(private readonly url: string, private readonly namespace: string, private readonly app: string) {}

  private update(nextSocket: Socket | null, nextIsConnected: boolean) {
    if (this.snapshot.socket === nextSocket && this.snapshot.isConnected === nextIsConnected) {
      return;
    }

    this.snapshot = {
      socket: nextSocket,
      isConnected: nextIsConnected,
    };
  }

  connect(id?: string, boardSessionToken?: string | null) {
    if (this.socket) {
      return;
    }

    const url = `${this.url}/${this.namespace}`;

    if (id) {
      this.setAuth(id, boardSessionToken);
    }

    const socket = io(url, {
      autoConnect: true,
      withCredentials: true,
      transports: ['websocket'],
      auth: this.auth,
      query: {
        app: this.app,
      },
    });

    socket.on('connect', () => {
      this.isConnected = true;
      this.update(this.socket, this.isConnected);
      this.emit();
    });

    socket.on('disconnect', reason => {
      this.isConnected = false;
      this.update(this.socket, this.isConnected);
      this.emit();

      if (reason === 'io server disconnect') {
        const credential = this.auth?.board_session_token ? 'present' : 'absent';

        console.error(
          `socket ${this.namespace}: disconnected by server, reason=${reason}, board_session_token=${credential}`
        );
      } else {
        console.warn(`socket ${this.namespace}: disconnect, reason=${reason}`);
      }
    });

    socket.on('connect_error', error => {
      console.error(`socket ${this.namespace}: connect_error`, error.message);
    });

    this.socket = socket;
    this.update(this.socket, this.isConnected);
    this.emit();
  }

  private setAuth(id: string, boardSessionToken?: string | null) {
    this.auth = boardSessionToken
      ? { 'x-restaurant-uuid': id, board_session_token: boardSessionToken }
      : { 'x-restaurant-uuid': id };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  getSnapshot(): SocketSnapshot {
    return this.snapshot;
  }

  subscribe(listener: SocketListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
    this.isConnected = false;
    this.update(this.socket, this.isConnected);
    this.emit();
  }
}
