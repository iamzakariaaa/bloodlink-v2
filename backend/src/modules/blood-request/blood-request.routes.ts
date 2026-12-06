import { Router } from "express";

import { requireAuth } from "../../middleware/auth.middleware.js";

import {
  bloodRequestController,
} from "./blood-request.controller.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/",
  bloodRequestController.create
);

router.get(
  "/",
  bloodRequestController.list
);

router.get(
  "/mine",
  bloodRequestController.listMine
);

router.get(
  "/:id",
  bloodRequestController.getById
);

router.patch(
  "/:id",
  bloodRequestController.update
);

router.patch(
  "/:id/status",
  bloodRequestController.updateStatus
);

export default router;
