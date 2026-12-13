import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../../utils/AppError.js";

import {
  notificationPreferenceService,
} from "./notification-preference.service.js";

import {
  updateNotificationPreferenceSchema,
} from "./notification-preference.schema.js";

export const notificationPreferenceController = {
  async getMine(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.auth) {
        throw new AppError(401, "Unauthorized");
      }

      const result =
        await notificationPreferenceService.getMine(
          req.auth.userId
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {
      next(error);
    }
  },

  async updateMine(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.auth) {
        throw new AppError(401, "Unauthorized");
      }

      const input =
        updateNotificationPreferenceSchema.parse(
          req.body
        );

      const result =
        await notificationPreferenceService.updateMine(
          req.auth.userId,
          input.nearbyAlertsEnabled
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {
      next(error);
    }
  },
};