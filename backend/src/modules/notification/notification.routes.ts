import { Router } from "express";

import {
  requireAuth
} from "../../middleware/auth.middleware.js";

import {
  notificationController,
} from "./notification.controller.js";

import {
  notificationPreferenceController,
} from "./notification-preference.controller.js";

const router = Router();

// PROTECT ALL NOTIFICATION ENDPOINTS
router.use(requireAuth);

// RETRIEVE NOTIFICATIONS
router.get(
  "/",
  notificationController.listMine
);

// RETRIEVE UNREAD COUNT
router.get(
  "/unread-count",
  notificationController.getUnreadCount
);

// MARK ALL AS READ
router.patch(
  "/read-all",
  notificationController.markAllAsRead
);

// MARK ONE AS READ
router.patch(
  "/:id/read",
  notificationController.markAsRead
);

router.get(
  "/preferences",
  notificationPreferenceController.getMine
);

router.patch(
  "/preferences",
  notificationPreferenceController.updateMine
);
export default router;