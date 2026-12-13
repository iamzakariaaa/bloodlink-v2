import "dotenv/config";

import { createServer } from "node:http";
import app from "./app.js";
import { prisma } from "./config/database.js";
import { initializeSocket } from "./socket/socket.js";
import {registerDomainEvents} from "./events/register-events.js";

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await prisma.$connect();
    console.log("PostgreSQL connected successfully");
    
    const httpServer = createServer(app);
    const io = initializeSocket(httpServer);
    registerDomainEvents(io);

    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`BloodLink API running on port ${PORT}`);
      console.log("Socket.IO server initialized");
    });

  } catch (error) {
    console.error("Failed to start server:", error);

    await prisma.$disconnect();

    process.exit(1);
  }
}

void startServer();