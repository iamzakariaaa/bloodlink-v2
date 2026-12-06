import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { authController } from "./auth.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later.",
  },
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many refresh attempts.",
  },
});

router.post(
  "/register",
  authLimiter,
  authController.register
);

router.post(
  "/login",
  authLimiter,
  authController.login
);

router.post(
  "/refresh",
  refreshLimiter,
  authController.refresh
);

router.post(
  "/logout",
  requireAuth,
  authController.logout
);

router.get(
  "/me",
  requireAuth,
  authController.me
);

export default router;
