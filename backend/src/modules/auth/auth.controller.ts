import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { authService } from "./auth.service.js";
import { AppError } from "../../utils/AppError.js";

import {
  registerSchema,
  loginSchema,
  refreshSchema,
} from "./auth.schema.js";

export const authController = {
  async register(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const input = registerSchema.parse(req.body);
      const result = await authService.register(input);

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async login(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const input = loginSchema.parse(req.body);
      const result = await authService.login(input);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async refresh(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const input = refreshSchema.parse(req.body);
      const result = await authService.refresh(input);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async logout(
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

      await authService.logout(
        req.auth.userId,
        req.auth.sessionId
      );

      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      next(error);
    }
  },

  async me(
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

      const user = await authService.me(
        req.auth.userId
      );

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },
};
