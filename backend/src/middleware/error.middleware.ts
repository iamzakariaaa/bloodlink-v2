import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  // VALIDATION ERRORS
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",

      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return;
  }

  // EXPECTED APPLICATION ERRORS
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  // HTTP REQUEST PARSING ERRORS
  if (
    error instanceof Error &&
    "type" in error
  ) {
    if (error.type === "entity.too.large") {
      res.status(413).json({
        success: false,
        message: "Request body is too large",
      });

      return;
    }

    if (error.type === "entity.parse.failed") {
      res.status(400).json({
        success: false,
        message: "Invalid JSON request",
      });

      return;
    }

    if (error.type === "encoding.unsupported") {
      res.status(415).json({
        success: false,
        message: "Unsupported request encoding",
      });

      return;
    }
  }

  // SANITIZED STRUCTURED LOGGING
  console.error(
    JSON.stringify({
      level: "error",
      timestamp: new Date().toISOString(),
      event: "unexpected_request_error",
      method: req.method,
      errorName:
        error instanceof Error
          ? error.name
          : "UnknownError",
      errorCode:
        error instanceof Error &&
        "code" in error &&
        typeof error.code === "string" &&
        /^P\d{4}$/.test(error.code)
          ? error.code
          : undefined,
    })
  );

  // NEVER EXPOSE INTERNAL ERROR DETAILS
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}