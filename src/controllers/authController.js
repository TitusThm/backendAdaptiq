import {
  registerUserWithPassword,
  loginUserWithPassword,
} from "../services/authService.js";
import jwt from "jsonwebtoken";
import passport from "passport";
import "../config/passport.js";

// HTTP POST /auth/register
export const registerWithPassword = async (req, res) => {
  try {
    const { email, password, firstName, lastName, gender, age } = req.body;
    console.log("registerWithPassword", email, password);
    const result = await registerUserWithPassword({
      email,
      password,
      firstName,
      lastName,
      gender,
      age,
    });
    res.status(201).json({
      message: "User registered successfully",
      ...result,
    });
  } catch (err) {
    res.status(400).json({ error: err });
  }
};

export const loginWithPassword = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await loginUserWithPassword({ email, password });

    // Generate JWT token with user data

    const token = jwt.sign(
      {
        sub: result.user._id,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        email: result.user.email,
        provider: "password",
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: result.user,
    });
  } catch (err) {
    res.status(401).json({
      message: err.message || "Authentication failed",
      code: err.code || "AUTH_ERROR",
    });
  }
};

// Function to handle Google OAuth callback
export const googleCallback = (req, res) => {
  passport.authenticate("google", {
    session: false,
    failureRedirect: "http://localhost:5173/login",
  })(req, res, () => {
    // Logic after successful Google authentication

    console.log("req.user", req);
    console.log("req.user.user", req.user.user);
    console.log("req.user.firstName", req.user.firstName);
    const token = jwt.sign(
      {
        sub: req.user.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
        provider: "google",
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    res.redirect(`http://localhost:5173/login?token=${token}`);
  });
};

// Function to handle Strava OAuth callback
export const stravaCallback = (req, res) => {
  passport.authenticate("strava", {
    session: false,
    failureRedirect: "http://localhost:5173/login",
  })(req, res, () => {
    // Logic after successful Strava authentication
    console.log("req.user", req);
    console.log("req.user.user", req.user.user);
    console.log("req.user.firstName", req.user.firstName);
    const token = jwt.sign(
      {
        sub: req.user.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
        provider: "strava",
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    res.redirect(`http://localhost:5173/login?token=${token}`);
  });
};

// function to handle google login
export const googleLogin = (req, res) => {
  passport.authenticate("google", { scope: ["email", "profile"] })(req, res);
};

export const stravaLogin = (req, res) => {
  passport.authenticate("strava", { scope: ["profile:read_all"] })(req, res);
};
