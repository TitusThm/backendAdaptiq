import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { createUser } from "../services/userService.js";
import dotenv from "dotenv";
dotenv.config();

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:3000/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;
        const firstName = profile.name.givenName;
        const lastName = profile.name.familyName;
        const providerId = profile.id; // Google ID
        const provider = "GOOGLE"; // The provider name

        // Use the createUser function to create a new user or return an existing one
        const user = await createUser(
          email,
          firstName,
          lastName,
          accessToken,
          refreshToken,
          providerId,
          provider
        );

        done(null, user);
      } catch (err) {
        done(err, null);
      }
    }
  )
);
