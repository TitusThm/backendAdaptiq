import express from "express";
import {
  getAchievementController,
  getAchievementTypesController,
  checkEligibleAchievementController,
  getAllAchievementsController,
} from "../controllers/achievementController.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// Protect all routes with JWT authentication
router.use(verifyToken);

// Get all achievements for the authenticated user
router.get("/", getAchievementController);

// Get a specific achievement by ID
router.post("/", checkEligibleAchievementController);

// Get all achievement types
router.get("/types", getAchievementTypesController);

// Get all achievements
router.get("/all", getAllAchievementsController);

export default router;
