import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import profileRoutes from "./modules/profile/profile.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import bloodRequestRoutes from "./modules/blood-request/blood-request.routes.js";
import donationResponseRoutes from "./modules/donation-response/donation-response.routes.js";
import donorRoutes from "./modules/donor/donor.routes.js";
import conversationRoutes from "./modules/conversation/conversation.routes.js";
import notificationRoutes from "./modules/notification/notification.routes.js";

import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

// SECURITY HEADERS
app.disable("x-powered-by");

app.use(helmet());

// GLOBAL API RATE LIMITER
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 300,

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// DISABLE CACHING OF API RESPONSES
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// LIMIT REQUEST FREQUENCY
app.use("/api", globalLimiter);

// LIMIT JSON PAYLOAD SIZE
app.use(express.json({ limit: "100kb" }));

// HEALTH CHECK
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "BloodLink API is running",
  });
});

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/requests", bloodRequestRoutes);
app.use("/api/responses", donationResponseRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/notifications", notificationRoutes);

// HANDLE UNKNOWN ROUTES
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// CENTRALIZED ERROR HANDLER
app.use(errorHandler);

export default app;