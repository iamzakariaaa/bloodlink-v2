import "./test-env.js";
import { createServer } from "node:http";
import app from "../../src/app.js";
import { initializeSocket } from "../../src/socket/socket.js";
import { registerDomainEvents, unregisterDomainEvents } from "../../src/events/register-events.js";
import { io as connect, type Socket } from "socket.io-client";

export async function startTestSocketServer() {
  const http = createServer(app);
  const io = initializeSocket(http);
  const clients = new Set<Socket>();
  await new Promise<void>((resolve, reject) => {
    http.once("error", reject);
    http.listen(0, "127.0.0.1", () => { http.off("error", reject); resolve(); });
  });
  const address = http.address();
  if (!address || typeof address === "string") throw new Error("Missing test server address");
  return {
    enableDomainEvents() { registerDomainEvents(io); },
    disableDomainEvents() { unregisterDomainEvents(); },
    client(token?: string) {
      const socket = connect(`http://127.0.0.1:${address.port}`, {
        auth: token ? { token } : {}, autoConnect: false,
        transports: ["websocket"], reconnection: false, forceNew: true, timeout: 5000,
      });
      clients.add(socket);
      return socket;
    },
    disconnectClients() { for (const socket of clients) socket.disconnect(); clients.clear(); },
    async close() {
      for (const socket of clients) socket.disconnect();
      clients.clear();
      unregisterDomainEvents();
      await new Promise<void>(resolve => io.close(() => resolve()));
    },
  };
}

export function waitSocketEvent<T = unknown>(socket: Socket, event: string, timeout = 5000): Promise<T> {
  return new Promise((resolve, reject) => {
    const listener = (data: T) => { clearTimeout(timer); socket.off(event, listener); resolve(data); };
    const timer = setTimeout(() => { socket.off(event, listener); reject(new Error(`Timed out waiting for ${event}`)); }, timeout);
    socket.on(event, listener);
  });
}
export async function connectTestSocket(socket: Socket) {
  await new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); socket.off("connect", success); socket.off("connect_error", failure); };
    const success = () => { cleanup(); resolve(); };
    const failure = (error: Error) => { cleanup(); reject(error); };
    const timer = setTimeout(() => failure(new Error("Connection timed out")), 6000);
    socket.once("connect", success); socket.once("connect_error", failure); socket.connect();
  });
  return socket;
}
export async function socketAck(socket: Socket, event: string, payload: unknown) {
  return socket.timeout(5000).emitWithAck(event, payload);
}
