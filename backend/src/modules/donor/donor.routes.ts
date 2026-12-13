import { Router } from "express";
import rateLimit from "express-rate-limit";

import { requireAuth } from
  "../../middleware/auth.middleware.js";

import { donorController } from
  "./donor.controller.js";

const router = Router();

// GENERAL DONOR SEARCH RATE LIMITER
const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,

  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => req.auth!.userId,

  message: {
    success: false,
    message:
      "Too many searches. Please try again shortly.",
  },
});

// GEOGRAPHIC SEARCH RATE LIMITER
const nearbySearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,

  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => req.auth!.userId,

  message: {
    success: false,
    message:
      "Too many nearby donor searches. Try again later.",
  },
});

// AUTHENTICATE ALL DONOR ENDPOINTS
router.use(requireAuth);

// REGISTER OR UPDATE LOCATION
router.put(
  "/location",
  donorController.upsertLocation
);

// GET PERSONAL LOCATION
router.get(
  "/location",
  donorController.getLocation
);

// REMOVE PERSONAL LOCATION
router.delete(
  "/location",
  donorController.removeLocation
);

// SEARCH COMPATIBLE DONORS
router.get(
  "/search",
  searchLimiter,
  donorController.search
);

// SEARCH NEARBY COMPATIBLE DONORS
router.get(
  "/nearby",
  nearbySearchLimiter,
  donorController.searchNearby
);

export default router;