import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../../utils/AppError.js";
import { profileService } from "./profile.service.js";

import {
  profileSchema,
  donorProfileSchema,
  availabilitySchema,
} from "./profile.schema.js";

function getUserId(req: Request): string {
  if (!req.auth) {
    throw new AppError(
      401,
      "Authentication required"
    );
  }

  return req.auth.userId;
}

export const profileController = {
  async getMe(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const data =
        await profileService.getMe(userId);

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async upsertProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);
      const input = profileSchema.parse(req.body);

      const data =
        await profileService.upsertProfile(
          userId,
          input
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async upsertDonorProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const input =
        donorProfileSchema.parse(req.body);

      const data =
        await profileService.upsertDonorProfile(
          userId,
          input
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateAvailability(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const input =
        availabilitySchema.parse(req.body);

      const data =
        await profileService.updateAvailability(
          userId,
          input.isAvailable
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async removeDonorProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      await profileService.removeDonorProfile(
        userId
      );

      res.status(200).json({
        success: true,
        message: "Donor profile removed",
      });
    } catch (error) {
      next(error);
    }
  },
};
