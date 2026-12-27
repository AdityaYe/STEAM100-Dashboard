import { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET =
  process.env.JWT_SECRET as string;

const REFRESH_SECRET =
  process.env.REFRESH_SECRET as string;

export const signAccessToken =
  (id: string) =>
    jwt.sign(
      { id },
      JWT_SECRET,
      { expiresIn: "15m" }
    );

const signRefreshToken =
  (id: string) =>
    jwt.sign(
      { id },
      REFRESH_SECRET,
      { expiresIn: "7d" }
    );

export interface TokenPayload {
  id: string;
  iat: number;
}

// iat has one-second precision, so compare whole seconds
export const isTokenRevoked = (
  token: TokenPayload,
  user: { sessionsValidFrom?: Date }
) =>
  !!user.sessionsValidFrom &&
  token.iat <
    Math.floor(user.sessionsValidFrom.getTime() / 1000);

const isProd =
  process.env.NODE_ENV === "production";

// Client and API are on different sites in production, so the cookie
// must be SameSite=None there or browsers never send it.
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
};

export const setRefreshCookie =
  (res: Response, id: string) =>
    res.cookie(
      "refreshToken",
      signRefreshToken(id),
      {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }
    );

export const clearRefreshCookie =
  (res: Response) =>
    res.clearCookie(
      "refreshToken",
      cookieOptions
    );
