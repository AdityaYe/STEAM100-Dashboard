import { RequestParamHandler } from "express";

import { AppError } from "../utils/AppError";

export const requireNumericId: RequestParamHandler =
  (_req, _res, next, id) =>
    next(
      /^\d{1,10}$/.test(id)
        ? undefined
        : new AppError("Invalid game id", 400)
    );
