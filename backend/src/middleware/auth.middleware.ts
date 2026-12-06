import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { prisma } from "../config/database.js";
import { AppError } from "../utils/AppError.js";
import { verifyAccessToken } from "../utils/token.js";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId: string;
      };
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    const token = authorization.slice(7).trim();

    const payload = verifyAccessToken(token);

    const session = await prisma.session.findFirst({
      where: {
        id: payload.sessionId,
        userId: payload.userId,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        id: true,
      },
    });

    if (!session) {
      throw new AppError(
        401,
        "Session is invalid or expired"
      );
    }

    req.auth = payload;

    next();
  } catch (error) {
    next(error);
  }
}
