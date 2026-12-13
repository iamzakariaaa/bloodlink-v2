import express from "express";
import helmet from "helmet";
import profileRoutes from "./modules/profile/profile.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import bloodRequestRoutes from "./modules/blood-request/blood-request.routes.js";
import donationResponseRoutes from "./modules/donation-response/donation-response.routes.js";
import donorRoutes from "./modules/donor/donor.routes.js";
import conversationRoutes from "./modules/conversation/conversation.routes.js"
import notificationRoutes from "./modules/notification/notification.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";


const app = express();

app.disable("x-powered-by");

app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "BloodLink API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/requests", bloodRequestRoutes);
app.use("/api/responses", donationResponseRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/notifications", notificationRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;
