import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";

import {
  authenticateSocket,
  ensureActiveSocket,
} from "./socket-auth.middleware.js";

import {
  registerConversationEvents,
} from "./conversation.events.js";

import {
  registerMessageEvents,
} from "./message.events.js";

import {
  registerReadEvents,
} from "./read.events.js";

import {
  getUserRoom,
} from "./socket.rooms.js";

export function initializeSocket(
  httpServer: HttpServer
): Server {
  const io = new Server(httpServer, {
    maxHttpBufferSize: 100_000,
  });

  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    console.log(
      "Client connected:",
      socket.id
    );

    console.log(
      "Authenticated user:",
      socket.data.userId
    );

    // Join the authenticated user's personal room.
    socket.join(
      getUserRoom(socket.data.userId)
    );

    registerConversationEvents(socket);

    registerMessageEvents(io, socket);

    registerReadEvents(io, socket);

    let checkingSession = false;

    const sessionTimer = setInterval(async () => {
      if (checkingSession) {
        return;
      }

      checkingSession = true;

      try {
        await ensureActiveSocket(socket);
      } finally {
        checkingSession = false;
      }
    }, 30_000);

    socket.on("disconnect", (reason) => {
      clearInterval(sessionTimer);

      console.log(
        "Client disconnected:",
        socket.id,
        reason
      );
    });
  });

  return io;
}