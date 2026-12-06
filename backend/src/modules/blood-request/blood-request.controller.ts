import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../../utils/AppError.js";

import {
  createRequestSchema,
  updateRequestSchema,
  requestStatusSchema,
  requestIdSchema,
  requestQuerySchema,
} from "./blood-request.schema.js";

import {
  bloodRequestService,
} from "./blood-request.service.js";

function getUserId(req: Request): string {
  if (!req.auth) {
    throw new AppError(
      401,
      "Authentication required"
    );
  }

  return req.auth.userId;
}

export const bloodRequestController = {
  async create(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const input =
        createRequestSchema.parse(req.body);

      const data =
        await bloodRequestService.create(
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

  async list(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query =
        requestQuerySchema.parse(req.query);

      const data =
        await bloodRequestService.list(query);

      res.status(200).json({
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
        requestQuerySchema.parse(req.query);

      const data =
        await bloodRequestService.listMine(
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

  async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const requestId =
        requestIdSchema.parse(req.params.id);

      const data =
        await bloodRequestService.getById(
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

  async update(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const requestId =
        requestIdSchema.parse(req.params.id);

      const input =
        updateRequestSchema.parse(req.body);

      const data =
        await bloodRequestService.update(
          requestId,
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

  async updateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = getUserId(req);

      const requestId =
        requestIdSchema.parse(req.params.id);

      const input =
        requestStatusSchema.parse(req.body);

      const data =
        await bloodRequestService.updateStatus(
          requestId,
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
