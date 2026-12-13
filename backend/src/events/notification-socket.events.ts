import type { Server } from "socket.io";

import {
  domainEvents,
} from "./domain-events.js";

import {
  emitToUser,
} from "../socket/socket.notifications.js";

export function registerNotificationSocketEvents(
  io: Server
): () => void {
  const unsubscribe: Array<() => void> = [];

  // NEW NOTIFICATION CREATED
  unsubscribe.push(
    domainEvents.subscribe(
      "notification.created",
      async (event) => {
        await emitToUser(
          io,
          event.userId,
          "notification:new",
          {
            notificationId:
              event.notificationId,
          }
        );
      }
    )
  );

  // NOTIFICATION READ STATE CHANGED
  unsubscribe.push(
    domainEvents.subscribe(
      "notification.read",
      async (event) => {
        await emitToUser(
          io,
          event.userId,
          "notification:updated",
          {}
        );
      }
    )
  );

  // REMOVE ALL REGISTERED LISTENERS
  return () => {
    for (const remove of unsubscribe) {
      remove();
    }
  };
}