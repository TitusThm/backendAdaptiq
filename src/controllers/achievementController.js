import {
  createAchievement,
  getUserAchievements,
  getAllAchievements,
  checkUserAchievements,
} from "../services/achievementService.js";
import { AchievementTypes } from "../models/Achievement.js";
import Notification from "../models/Notification.js";

/**
 * Get all achievements for the authenticated user
 * @route GET /api/achievements/me
 */
export const getAchievementController = async (req, res) => {
  try {
    const userId = req.user.sub; // Assuming user is attached by auth middleware
    const achievements = await getUserAchievements(userId);

    res.status(200).json({
      success: true,
      data: achievements,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get all achievements in the system
 * @route GET /api/achievements
 */
export const getAllAchievementsController = async (req, res) => {
  try {
    const achievements = await getAllAchievements();

    res.status(200).json({
      success: true,
      data: achievements,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get available achievement types
 * @route GET /api/achievements/types
 */
export const getAchievementTypesController = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: AchievementTypes,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Check and create eligible achievements for the authenticated user
 * @route GET /api/achievements/check-eligible
 */
export const checkEligibleAchievementController = async (req, res) => {
  try {
    console.log("checkEligibleAchievementController");
    const userId = req.user.sub; // Assuming user is attached by auth middleware
    console.log("userId", req.user.sub);
    // Get eligible achievement types
    const eligibleTypes = await checkUserAchievements(userId);

    // Create all eligible achievements
    const newAchievements = await createAchievement(userId, eligibleTypes);

    // Create notifications for each new achievement
    await Promise.all(
      newAchievements.map((achievement) =>
        Notification.createAchievementNotification(userId, achievement)
      )
    );

    res.status(200).json({
      success: true,
      data: {
        eligibleTypes,
        createdAchievements: newAchievements,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
