import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  conversationIdSchema,
  conversationQuerySchema,
  messageHistoryQuerySchema,
} from "./conversation.schema.js";

import {
  conversationService,
} from "./conversation.service.js";

export const conversationController = {

  async listMine(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query =
        conversationQuerySchema.parse(req.query);

      const result =
        await conversationService.listMine(
          req.auth!.userId,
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

  async listMessages(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const conversationId =
        conversationIdSchema.parse(
          req.params.id
        );

      const query =
        messageHistoryQuerySchema.parse(
          req.query
        );

      const result =
        await conversationService.listMessages(
          conversationId,
          req.auth!.userId,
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
  ) {
    try {
      const result =
        await conversationService.getUnreadCount(
          req.auth!.userId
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