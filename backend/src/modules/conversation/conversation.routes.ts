import { Router } from "express";

import {
  requireAuth,
} from "../../middleware/auth.middleware.js";

import {
  conversationController,
} from "./conversation.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
  "/",
  conversationController.listMine
);

router.get(
  "/unread-count",
  conversationController.getUnreadCount
);

router.get(
  "/:id/messages",
  conversationController.listMessages
);

export default router;