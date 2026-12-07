import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../../utils/AppError.js";

import {
  donorSearchSchema,
} from "./donor.schema.js";

import { donorService } from "./donor.service.js";

export const donorController = {
  async search(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.auth) {
        throw new AppError(
          401,
          "Authentication required"
        );
      }

      const input =
        donorSearchSchema.parse(req.query);

      const data = await donorService.search(
        req.auth.userId,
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
