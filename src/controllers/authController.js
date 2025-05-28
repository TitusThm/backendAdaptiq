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
    const { email, password } = req.body;
    console.log("registerWithPassword", email, password);
    const result = await registerUserWithPassword({ email, password });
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
        id: result.user._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    console.log("NEW TOKEN in login:", token);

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
    failureRedirect: "/login",
  })(req, res, () => {
    // Logic after successful Google authentication
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });
    res.redirect(`http://localhost:5173/login?token=${token}`);
  });
};

// function to handle google login
export const googleLogin = (req, res) => {
  passport.authenticate("google", { scope: ["email", "profile"] })(req, res);
};
