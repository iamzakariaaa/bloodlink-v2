import "dotenv/config";

import { createServer } from "node:http";

import app from "./app.js";
import { prisma } from "./config/database.js";
import { initializeSocket } from "./socket/socket.js";

import {
  registerDomainEvents,
  unregisterDomainEvents,
} from "./events/register-events.js";

const PORT = Number(process.env.PORT) || 3000;

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function startServer() {
  try {
    await prisma.$connect();

    console.log("PostgreSQL connected successfully");

    const httpServer = createServer(app);

    const io = initializeSocket(httpServer);

    registerDomainEvents(io);

    let isShuttingDown = false;

    // GRACEFUL SHUTDOWN
    async function shutdown(
      reason: string,
      exitCode = 0
    ): Promise<void> {
      if (isShuttingDown) {
        return;
      }

      isShuttingDown = true;

      console.log(
        `Shutting down server: ${reason}`
      );

      // PREVENT SHUTDOWN FROM HANGING FOREVER
      const forceShutdown = setTimeout(() => {
        console.error("Shutdown timeout exceeded");
        process.exit(1);
      }, SHUTDOWN_TIMEOUT_MS);

      forceShutdown.unref();

      try {
        // CLOSE SOCKET.IO AND HTTP SERVER
        await new Promise<void>((resolve) => {
          io.close(() => {
            resolve();
          });
        });

        // REMOVE DOMAIN EVENT SUBSCRIBERS
        unregisterDomainEvents();

        // RELEASE DATABASE CONNECTIONS
        await prisma.$disconnect();

        console.log(
          "Server shutdown completed successfully"
        );

        clearTimeout(forceShutdown);

        process.exit(exitCode);

      } catch {
        console.error("Graceful shutdown failed");

        clearTimeout(forceShutdown);

        process.exit(1);
      }
    }

    // HANDLE CTRL+C
    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });

    // HANDLE PRODUCTION TERMINATION
    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });

    // HANDLE HTTP SERVER ERRORS
    httpServer.on("error", (error) => {
      console.error(
        "HTTP server error:",
        error.name
      );

      void shutdown("HTTP server error", 1);
    });

    // START SERVER
    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(
        `BloodLink API running on port ${PORT}`
      );

      console.log(
        "Socket.IO server initialized"
      );
    });

  } catch (error) {
    console.error(
      "Failed to start server:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    try {
      await prisma.$disconnect();
    } finally {
      process.exit(1);
    }
  }
}

void startServer();