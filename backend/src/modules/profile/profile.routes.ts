import { Router } from "express";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { profileController } from "./profile.controller.js";

const router = Router();

// Every profile endpoint requires authentication.
router.use(requireAuth);

router.get(
  "/me",
  profileController.getMe
);

router.put(
  "/me",
  profileController.upsertProfile
);

router.put(
  "/donor",
  profileController.upsertDonorProfile
);

router.patch(
  "/donor/availability",
  profileController.updateAvailability
);

router.delete(
  "/donor",
  profileController.removeDonorProfile
);

export default router;
