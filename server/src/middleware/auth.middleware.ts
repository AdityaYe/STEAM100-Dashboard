import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

import { User } from "../models/User.models";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { isTokenRevoked, TokenPayload } from "../utils/token";

const authenticate = async (authHeader: string) => {
  let token: TokenPayload;

  try {
    token = jwt.verify(
      authHeader.slice("Bearer ".length),
      process.env.JWT_SECRET as string
    ) as TokenPayload;
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }

  const user = await User.findById(token.id).select("-password");

  if (!user) {
    throw new AppError("User not found", 401);
  }

  if (isTokenRevoked(token, user)) {
    throw new AppError("Invalid or expired token", 401);
  }

  return user;
};

/* REQUIRED AUTH */
export const protect = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      throw new AppError("Not authorized", 401);
    }

    req.user = await authenticate(authHeader);
    next();
  }
);

/* OPTIONAL AUTH */
// No token means guest. An expired token is a 401, so the client
// refreshes it instead of silently being treated as a guest.
export const optionalAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (authHeader?.startsWith("Bearer ")) {
      req.user = await authenticate(authHeader);
    }

    next();
  }
);
