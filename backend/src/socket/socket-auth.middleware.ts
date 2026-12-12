import type { Socket } from "socket.io";

import { prisma } from "../config/database.js";
import { verifyAccessToken } from "../utils/token.js";

async function validateSocketIdentity(socket: Socket) {
  const token = socket.handshake.auth.token;

  if (
    typeof token !== "string" ||
    token.trim().length === 0
  ) {
    throw new Error("Unauthorized");
  }

  const payload = verifyAccessToken(token);

  const { userId, sessionId } = payload;

  if (!userId || !sessionId) {
    throw new Error("Unauthorized");
  }

  const session = await prisma.session.findFirst({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    select: {
      id: true,
    },
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  return payload;
}

// AUTHENTICATE INITIAL CONNECTION
export async function authenticateSocket(
  socket: Socket,
  next: (error?: Error) => void
): Promise<void> {
  try {
    const identity = await validateSocketIdentity(socket);

    socket.data.userId = identity.userId;
    socket.data.sessionId = identity.sessionId;

    next();
  } catch {
    next(new Error("Unauthorized"));
  }
}

// REVALIDATE AN ACTIVE CONNECTION
export async function ensureActiveSocket(
  socket: Socket
): Promise<boolean> {
  if (!socket.connected) {
    return false;
  }

  try {
    const identity = await validateSocketIdentity(socket);

    if (
      identity.userId !== socket.data.userId ||
      identity.sessionId !== socket.data.sessionId
    ) {
      throw new Error("Unauthorized");
    }

    return socket.connected;
  } catch {
    socket.emit("auth:expired", {
      message: "Authentication is no longer valid",
    });

    socket.disconnect(true);

    return false;
  }
}