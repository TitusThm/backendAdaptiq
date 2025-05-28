import express from "express";
import {
  googleCallback,
  registerWithPassword,
  loginWithPassword,
  googleLogin,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import jwt from "jsonwebtoken";

const router = express.Router();

router.post("/register", registerWithPassword); // no passport used
router.post("/login", loginWithPassword);

router.get("/google", googleLogin);
router.get("/google/callback", googleCallback);

export default router;
