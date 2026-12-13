import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  notificationService,
} from "./notification.service.js";

import {
  notificationIdSchema,
  notificationQuerySchema,
} from "./notification.schema.js";

export const notificationController = {

  async listMine(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.auth!.userId;

      const query =
        notificationQuerySchema.parse(req.query);

      const result =
        await notificationService.listMine(
          userId,
          query
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {
      next(error);
    }
  },

  async getUnreadCount(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.auth!.userId;

      const result =
        await notificationService.getUnreadCount(
          userId
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {
      next(error);
    }
  },

  async markAsRead(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.auth!.userId;

      const notificationId =
        notificationIdSchema.parse(
          req.params.id
        );

      const result =
        await notificationService.markAsRead(
          userId,
          notificationId
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {
      next(error);
    }
  },

  async markAllAsRead(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.auth!.userId;

      const result =
        await notificationService.markAllAsRead(
          userId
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