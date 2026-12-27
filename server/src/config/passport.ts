import passport from "passport";
import {
  Strategy as GoogleStrategy,
  Profile,
} from "passport-google-oauth20";

import { findUserByEmail, User } from "../models/User.models";

export const findOrCreateGoogleUser = async (
  profile: Profile
) => {
  const email = profile.emails?.[0]?.value;

  if (!email) {
    return null;
  }

  const user = await findUserByEmail(email);

  if (!user) {
    return User.create({
      username: profile.displayName,
      email,
      googleId: profile.id,
    });
  }

  if (!user.googleId) {
    // Registration does not verify emails, so whoever set this password
    // may not own the address. Drop it and any session opened with it.
    user.googleId = profile.id;
    user.set("password", undefined);
    user.sessionsValidFrom = new Date();
    await user.save();
  }

  return user;
};

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      callbackURL: "/api/auth/google/callback",
    },
    async (
      _accessToken: string,
      _refreshToken: string,
      profile: Profile,
      done
    ) => {
      try {
        const user = await findOrCreateGoogleUser(profile);
        return done(null, user ?? false);
      } catch (error) {
        return done(error, false);
      }
    }
  )
);
