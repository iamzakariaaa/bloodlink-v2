import { Router } from "express";

import {
  requireAuth,
} from "../../middleware/auth.middleware.js";

import {
  donationResponseController,
} from "./donation-response.controller.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/",
  donationResponseController.create
);

router.get(
  "/mine",
  donationResponseController.listMine
);

router.get(
  "/request/:requestId",
  donationResponseController.listByRequest
);

router.get(
  "/request/:requestId/mine",
  donationResponseController.getMyResponse
);

router.patch(
  "/:id/status",
  donationResponseController.updateStatus
);

export default router;
