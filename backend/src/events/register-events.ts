import type { Server } from "socket.io";
import {registerNotificationEvents} from "./notification.events.js";
import {registerNotificationSocketEvents} from "./notification-socket.events.js";

let unsubscribe: (() => void) | null = null;

export function registerDomainEvents(
  io: Server
): void {
  if (unsubscribe !== null) {
    return;
  }

  // BUSINESS EVENT SUBSCRIBERS
  const removeNotificationEvents =
    registerNotificationEvents();

  // REAL-TIME EVENT SUBSCRIBERS
  const removeSocketEvents =
    registerNotificationSocketEvents(io);

  // COMBINE CLEANUP FUNCTIONS
  unsubscribe = () => {
    removeNotificationEvents();
    removeSocketEvents();
  };

  console.log(
    "Domain event subscribers registered"
  );
}

export function unregisterDomainEvents(): void {
  if (unsubscribe === null) {
    return;
  }

  unsubscribe();

  unsubscribe = null;
}