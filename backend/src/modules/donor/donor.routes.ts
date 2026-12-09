import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  requireAuth,
} from "../../middleware/auth.middleware.js";

import {
  donorController,
} from "./donor.controller.js";

const router = Router();

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 30,

  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => {
    return req.auth!.userId;
  },

  message: {
    success: false,
    message:
      "Too many searches. Please try again shortly.",
  },
});

const nearbySearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => req.auth!.userId,

  message: {
    success: false,
    message: "Too many nearby donor searches. Try again later.",
  },
});

router.use(requireAuth);

router.put(
  "/location",
  requireAuth,
  donorController.upsertLocation
);

router.get(
  "/location",
  requireAuth,
  donorController.getLocation
);

router.delete(
  "/location",
  requireAuth,
  donorController.removeLocation
);

router.get(
  "/search",
  searchLimiter,
  donorController.search
);

router.get(
  "/nearby",
  requireAuth,
  nearbySearchLimiter,
  donorController.searchNearby
);



export default router;
