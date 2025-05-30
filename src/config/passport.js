import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as StravaStrategy } from "passport-strava-oauth2";
import { createUser } from "../services/userService.js";
import dotenv from "dotenv";
import { loginUserWithPassword } from "../services/authService.js";
import { setPictureUrl } from "../services/userService.js";

dotenv.config();

// Google Strategy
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

        console.log("profile", profile);
        // Use the createUser function to create a new user or return an existing one
        const user = await createUser({
          email: email,
          firstName: firstName,
          lastName: lastName,
          //accessToken: accessToken,x
          refreshToken: refreshToken,
          provider_id: providerId,
          provider: provider,
        });

        // Set the picture url
        const pictureUrl = profile.photos[0].value;
        console.log("pictureUrl", pictureUrl);
        if (pictureUrl) {
          await setPictureUrl(user._id, pictureUrl);
        }

        console.log("user", user);

        done(null, user);
      } catch (err) {
        done(err, null);
      }
    }
  )
);

// Strava Strategy
passport.use(
  new StravaStrategy(
    {
      clientID: process.env.STRAVA_CLIENT_ID,
      clientSecret: process.env.STRAVA_CLIENT_SECRET,
      callbackURL: "http://localhost:3000/auth/strava/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        console.log("StravaStrategy: profile", profile);
        const email = profile.emails[0].value;
        const firstName = profile.name.givenName;
        const lastName = profile.name.familyName;
        const providerId = profile.id; // Strava ID
        const provider = "STRAVA"; // The provider name
        const expiresAt = profile.expiresAt;

        const user = await createUser({
          firstName: firstName,
          lastName: lastName,
          accessToken: accessToken,
          refreshToken: refreshToken,
          provider_id: providerId,
          provider: provider,
          expiresAt: expiresAt,
        });

        // Set the picture url
        const pictureUrl = profile.profile;
        console.log("pictureUrl", pictureUrl);
        if (pictureUrl) {
          await setPictureUrl(user._id, pictureUrl);
        }

        console.log("AccessToken", accessToken);
        console.log("RefreshToken", refreshToken);

        console.log("StravaStrategy: profile", profile);
        done(null, user);
      } catch (err) {
        console.log("StravaStrategy error:", err);
        done(err, null);
      }
    }
  )
);

// Password Strategy
passport.use(
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "password",
      //session: false, // Disable session since we're using JWT
    },
    async (email, password, done, info) => {
      console.log("LocalStrategy: attempting login for", email);

      try {
        const result = await loginUserWithPassword({ email, password });
        console.log("result", result);

        if (!result || !result.user) {
          return done(null, false, {
            message: "Invalid credentials",
            code: "INVALID_CREDENTIALS",
          });
        }

        return done(null, result);
      } catch (err) {
        console.log("LocalStrategy error:", err);
        // Ensure we always return a valid error object
        const errorInfo = {
          message: err?.message || "Authentication failed",
          code: err?.code || "AUTH_ERROR",
        };
        return done(null, false, errorInfo);
      }
    }
  )
);
