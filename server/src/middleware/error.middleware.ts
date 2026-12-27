import {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {

  if (err instanceof ZodError) {
    return res.status(400).json({
        success: false,
        message: err.issues[0]?.message || "Validation error",
    });
}

  if (err instanceof AppError) {
    return res.status(
      err.statusCode
    ).json({
      success: false,
      message: err.message,
    });
}

  // unique index hit by two concurrent writes
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Already exists",
    });
  }

  // body-parser errors (malformed JSON, body too large)
  if (err?.expose && err.status < 500) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
    });
  }

  logger.error(err);

  return res.status(500).json({
    success: false,
    message:
      "Internal Server Error",
  });
};