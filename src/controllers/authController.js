import {
  registerUserWithPassword,
  loginUserWithPassword,
  forgotPassword,
  resetPassword,
  changePassword,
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

// functions to handle forgot password
export const forgotPasswordController = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required",
        code: "MISSING_EMAIL",
      });
    }

    const result = await forgotPassword({ email });

    // Always return 200 to prevent user enumeration
    res.status(200).json(result);
  } catch (error) {
    console.error("Password reset controller error:", error);

    // Always return success to prevent user enumeration
    res.status(200).json({
      message:
        "If a user with this email exists, they will receive a password reset link.",
      code: "EMAIL_SENT",
    });
  }
};

export const resetPasswordController = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        message: "Token and new password are required",
        code: "MISSING_PARAMETERS",
      });
    }

    // Verify and decode the token
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Check if it's a password reset token
      if (decoded.type !== "password_reset") {
        return res.status(400).json({
          message: "Invalid reset token",
          code: "INVALID_TOKEN",
        });
      }

      const result = await resetPassword({
        newPassword,
        email: decoded.email,
      });

      res.status(200).json(result);
    } catch (tokenError) {
      return res.status(400).json({
        message: "Invalid or expired reset token",
        code: "INVALID_TOKEN",
      });
    }
  } catch (error) {
    console.error("Password reset controller error:", error);
    res.status(500).json({
      message: "Failed to reset password",
      code: error.code || "RESET_FAILED",
    });
  }
};

export const changePasswordController = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const email = req.user.email; // Get email from JWT token

    if (!newPassword) {
      return res.status(400).json({
        message: "New password is required",
        code: "MISSING_PASSWORD",
      });
    }

    const result = await changePassword({ email, newPassword });
    res.status(200).json(result);
  } catch (error) {
    console.error("Change password controller error:", error);
    res.status(error.code === "USER_NOT_FOUND" ? 404 : 400).json({
      message: error.message || "Failed to change password",
      code: error.code || "CHANGE_PASSWORD_ERROR",
    });
  }
};
