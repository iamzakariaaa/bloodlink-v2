import type { Server } from "socket.io";

import {
  getUserRoom,
} from "./socket.rooms.js";

import {
  ensureActiveSocket,
} from "./socket-auth.middleware.js";

export async function emitToUser(
  io: Server,
  userId: string,
  event: string,
  data: unknown
): Promise<void> {
  const room = getUserRoom(userId);

  const recipients = await io
    .in(room)
    .fetchSockets();

  await Promise.allSettled(
    recipients.map(async (recipient) => {
      const target = io.sockets.sockets.get(
        recipient.id
      );

      if (!target) {
        return;
      }

      if (!(await ensureActiveSocket(target))) {
        return;
      }

      if (
        target.connected &&
        target.data.userId === userId &&
        target.rooms.has(room)
      ) {
        target.emit(event, data);
      }
    })
  );
}