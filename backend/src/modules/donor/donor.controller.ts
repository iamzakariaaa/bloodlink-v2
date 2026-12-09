import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../../utils/AppError.js";

import {
  donorSearchSchema,
  updateLocationSchema,
} from "./donor.schema.js";

import { donorService } from "./donor.service.js";
import { donorLocationService } from "./donor-location.service.js";
import { donorNearbyService } from "./donor-nearby.service.js";
import { nearbyDonorSearchSchema } from "./donor.schema.js";

export const donorController = {
  async searchNearby(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const input = nearbyDonorSearchSchema.parse(
        req.query
      );

      const result = await donorNearbyService.searchNearby(
        req.auth!.userId,
        input
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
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
  async upsertLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateLocationSchema.parse(req.body);

    const location = await donorLocationService.upsertLocation(
      req.auth!.userId,
      input
    );

    res.status(200).json({
      success: true,
      data: location,
    });
  } catch (error) {
    next(error);
  }
},

async getLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const location = await donorLocationService.getLocation(
      req.auth!.userId
    );

    res.status(200).json({
      success: true,
      data: location,
    });
  } catch (error) {
    next(error);
  }
},

async removeLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await donorLocationService.removeLocation(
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
