import "dotenv/config";
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";
import { AppError } from "./AppError.js";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 64) {
  throw new Error("A secure JWT_SECRET is required");
}

export interface AccessTokenPayload {
  userId: string;
  sessionId: string;
}

export function generateAccessToken(
  userId: string,
  sessionId: string
): string {
  return jwt.sign(
    { sessionId },
    JWT_SECRET!,
    {
      subject: userId,
      expiresIn: "15m",
      algorithm: "HS256",
      issuer: "bloodlink-api",
      audience: "bloodlink-mobile",
    }
  );
}

export function verifyAccessToken(
  token: string
): AccessTokenPayload {
  try {
    const payload = jwt.verify(token, JWT_SECRET!, {
      algorithms: ["HS256"],
      issuer: "bloodlink-api",
      audience: "bloodlink-mobile",
    });

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      typeof payload.sessionId !== "string" ||
      typeof payload.exp !== "number"
    ) {
      throw new Error("Invalid token payload");
    }

    return {
      userId: payload.sub,
      sessionId: payload.sessionId,
    };
  } catch {
    throw new AppError(
      401,
      "Invalid or expired access token"
    );
  }
}

export function generateRefreshToken(): string {
  return randomBytes(64).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function getRefreshTokenExpiry(): Date {
  return new Date(
    Date.now() + 30 * 24 * 60 * 60 * 1000
  );
}
