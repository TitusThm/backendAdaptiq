import express from "express";
import {
  googleCallback,
  loginWithPassword,
  registerWithPassword,
} from "../controllers/authController.js";
import passport from "passport";
import "../config/passport.js";

const router = express.Router();

router.post("/login", loginWithPassword);
router.post("/register", registerWithPassword);

router.get(
  "/google",
  passport.authenticate("google", { scope: ["email", "profile"] })
);
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/login",
  }),
  googleCallback
);

export default router;
