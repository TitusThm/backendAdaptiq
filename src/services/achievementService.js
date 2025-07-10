import Achievement, { AchievementTypes } from "../models/Achievement.js";
import TrainingPlan from "../models/TrainingPlan.js";
import Goal from "../models/Goal.js";
import Activity from "../models/Activity.js";

/**
 * Create new achievements for a user
 * @param {string} userId - The ID of the user earning the achievement
 * @param {string|string[]} types - Single achievement type or array of achievement types from AchievementTypes
 * @returns {Promise<Achievement|Achievement[]>} The created achievement(s)
 */
export const createAchievement = async (userId, types) => {
  try {
    // Convert single type to array for consistent handling
    const achievementTypes = Array.isArray(types) ? types : [types];

    // Validate that all achievement types exist
    const invalidTypes = achievementTypes.filter(
      (type) => !Object.values(AchievementTypes).includes(type)
    );
    if (invalidTypes.length > 0) {
      throw new Error(
        `Invalid achievement type(s): ${invalidTypes.join(", ")}`
      );
    }

    // Get user's existing achievements to avoid duplicates
    const existingAchievements = await Achievement.find({
      user: userId,
      type: { $in: achievementTypes },
    });
    const existingTypes = new Set(existingAchievements.map((a) => a.type));

    // Filter out types that user already has
    const newTypes = achievementTypes.filter(
      (type) => !existingTypes.has(type)
    );

    if (newTypes.length === 0) {
      return []; // Return empty array if no new achievements to create
    }

    // Create achievements for each new type
    const achievements = await Promise.all(
      newTypes.map(async (type) => {
        const config = Achievement.getConfig(type);
        if (!config) {
          throw new Error(
            `Achievement configuration not found for type: ${type}`
          );
        }

        const achievement = new Achievement({
          name: config.name,
          type,
          icon: config.icon,
          achievedAt: new Date(),
          user: userId,
        });

        return achievement.save();
      })
    );

    // If original input was single type, return single achievement, otherwise return array
    return Array.isArray(types) ? achievements : achievements[0];
  } catch (error) {
    throw error;
  }
};

/**
 * Get all achievements for a specific user
 * @param {string} userId - The ID of the user
 * @returns {Promise<Achievement[]>} Array of achievements
 */
export const getUserAchievements = async (userId) => {
  try {
    return await Achievement.find({ user: userId }).sort({ achievedAt: -1 });
  } catch (error) {
    throw error;
  }
};

/**
 * Get all achievements in the system
 * @returns {Promise<Achievement[]>} Array of all achievements
 */
export const getAllAchievements = async () => {
  try {
    return await Achievement.find()
      .populate("user", "username email")
      .sort({ achievedAt: -1 });
  } catch (error) {
    throw error;
  }
};

/**
 * Check which achievements a user is eligible for
 * @param {string} userId - The ID of the user to check achievements for
 * @returns {Promise<string[]>} Array of achievement types the user is eligible for
 */
export const checkUserAchievements = async (userId) => {
  try {
    console.log("checkUserAchievements");
    // Get user's existing achievements
    const existingAchievements = await Achievement.find({ user: userId });
    const existingTypes = new Set(existingAchievements.map((a) => a.type));

    // Initialize array for eligible achievement types
    const eligibleAchievements = [];

    // Get user's training plan
    const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate({
      path: "trainingSessions",
      options: { sort: { date: -1 } }, // Sort by date descending to get most recent first
    });

    // Get user's achieved goals
    const achievedGoals = await Goal.find({
      user: userId,
      status: "achieved",
    });

    // Get user's latest activity
    const latestActivity = await Activity.findOne({ user: userId }).sort({
      startTime: -1,
    }); // Get the most recent activity

    if (trainingPlan) {
      console.log("trainingPlan", trainingPlan);
      // Check FIRST_TRAINING achievement using trainingSessions from plan
      if (
        !existingTypes.has(AchievementTypes.FIRST_TRAINING) &&
        trainingPlan.trainingSessions.length > 0
      ) {
        eligibleAchievements.push(AchievementTypes.FIRST_TRAINING);
      }

      // Check COMPLETE_TRAINING_PLAN achievement
      if (
        !existingTypes.has(AchievementTypes.COMPLETE_TRAINING_PLAN) &&
        trainingPlan.completed
      ) {
        eligibleAchievements.push(AchievementTypes.COMPLETE_TRAINING_PLAN);
      }

      // Check workout count achievements
      if (
        trainingPlan.trainingSessions.length >= 100 &&
        !existingTypes.has(AchievementTypes.STREAK_100_DAYS)
      ) {
        eligibleAchievements.push(AchievementTypes.STREAK_100_DAYS);
      }
      if (
        trainingPlan.trainingSessions.length >= 30 &&
        !existingTypes.has(AchievementTypes.STREAK_30_DAYS)
      ) {
        eligibleAchievements.push(AchievementTypes.STREAK_30_DAYS);
      }
      if (
        trainingPlan.trainingSessions.length >= 7 &&
        !existingTypes.has(AchievementTypes.STREAK_7_DAYS)
      ) {
        eligibleAchievements.push(AchievementTypes.STREAK_7_DAYS);
      }

      // Check time-based achievements using the latest activity
      if (latestActivity) {
        const activityTime = new Date(latestActivity.startTime);
        const activityHour = activityTime.getHours();
        const dayOfWeek = activityTime.getDay();

        // Check EARLY_BIRD achievement (activities before 8 AM)
        if (
          activityHour < 8 &&
          !existingTypes.has(AchievementTypes.EARLY_BIRD)
        ) {
          eligibleAchievements.push(AchievementTypes.EARLY_BIRD);
        }

        // Check NIGHT_OWL achievement (activities after 8 PM)
        if (
          activityHour >= 20 &&
          !existingTypes.has(AchievementTypes.NIGHT_OWL)
        ) {
          eligibleAchievements.push(AchievementTypes.NIGHT_OWL);
        }

        // Check WEEKEND_WARRIOR achievement (activities on weekends)
        if (
          (dayOfWeek === 0 || dayOfWeek === 6) && // Sunday = 0, Saturday = 6
          !existingTypes.has(AchievementTypes.WEEKEND_WARRIOR)
        ) {
          eligibleAchievements.push(AchievementTypes.WEEKEND_WARRIOR);
        }
      }
    }

    // Check FIRST_GOAL_ACHIEVED achievement
    if (
      !existingTypes.has(AchievementTypes.FIRST_GOAL_ACHIEVED) &&
      achievedGoals.length > 0
    ) {
      eligibleAchievements.push(AchievementTypes.FIRST_GOAL_ACHIEVED);
    }

    return eligibleAchievements;
  } catch (error) {
    throw error;
  }
};
