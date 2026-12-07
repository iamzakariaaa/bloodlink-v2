import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../../utils/AppError.js";

import {
  createResponseSchema,
  responseIdSchema,
  responseRequestIdSchema,
  updateResponseStatusSchema,
  responseQuerySchema,
} from "./donation-response.schema.js";

import {
  donationResponseService,
} from "./donation-response.service.js";

function getUserId(req: Request): string {
  if (!req.auth) {
    throw new AppError(
      401,
      "Authentication required"
    );
  }

  return req.auth.userId;
}

export const donationResponseController = {
  async create(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const input =
        createResponseSchema.parse(req.body);

      const data =
        await donationResponseService.create(
          userId,
          input
        );

      res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async listMine(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const query =
        responseQuerySchema.parse(req.query);

      const data =
        await donationResponseService.listMine(
          userId,
          query
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async listByRequest(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const requestId =
        responseRequestIdSchema.parse(
          req.params.requestId
        );

      const query =
        responseQuerySchema.parse(req.query);

      const data =
        await donationResponseService.listByRequest(
          requestId,
          userId,
          query
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async getMyResponse(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const requestId =
        responseRequestIdSchema.parse(
          req.params.requestId
        );

      const data =
        await donationResponseService.getMyResponse(
          requestId,
          userId
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const responseId =
        responseIdSchema.parse(req.params.id);

      const input =
        updateResponseStatusSchema.parse(req.body);

      const data =
        await donationResponseService.updateStatus(
          responseId,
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
};
