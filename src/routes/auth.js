import express from "express";
import {
  googleCallback,
  registerWithPassword,
  loginWithPassword,
  googleLogin,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import jwt from "jsonwebtoken";
import passport from "passport";
import "../config/passport.js";

const router = express.Router();

router.post("/register", registerWithPassword); // no passport used
router.post("/login", loginWithPassword);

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
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.redirect(`http://localhost:5173/login?token=${token}`);
  }
);

export default router;
