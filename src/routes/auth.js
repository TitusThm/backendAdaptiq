import express from "express";
import {
  stravaLogin,
  registerWithPassword,
  loginWithPassword,
  googleLogin,
  forgotPasswordController,
  resetPasswordController,
  changePasswordController,
} from "../controllers/authController.js";
import jwt from "jsonwebtoken";
import passport from "passport";
import "../config/passport.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// register and login with password
router.post("/register", registerWithPassword);
router.post("/login", loginWithPassword);

// google login
router.get("/google", googleLogin);
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/login",
  }),
  (req, res) => {
    // req.user is guaranteed to be defined here
    const user = req.user;

    const token = jwt.sign(
      {
        sub: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        provider: "google",
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.redirect(`http://localhost:5173/login?token=${token}`);
  }
);

// strava login
router.get("/strava", stravaLogin);
router.get(
  "/strava/callback",
  passport.authenticate("strava", {
    session: false,
    failureRedirect: "http://localhost:5173/login",
  }),
  (req, res) => {
    // Logic after successful Strava authentication
    const user = req.user;
    console.log("stravauser", user);
    const token = jwt.sign(
      {
        sub: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        provider: "strava",
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    res.redirect(`http://localhost:5173/login?token=${token}`);
  }
);

// forgot password, reset password, change password
router.post("/forgot-password", forgotPasswordController);
router.post("/reset-password", verifyToken, resetPasswordController);
router.post("/change-password", verifyToken, changePasswordController);

export default router;
