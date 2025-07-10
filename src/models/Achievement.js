import mongoose from "mongoose";
const { Schema } = mongoose;

// Achievement types enum
const ACHIEVEMENT_TYPES = {
  FIRST_TRAINING: "FIRST_TRAINING",
  COMPLETE_TRAINING_PLAN: "COMPLETE_TRAINING_PLAN",
  STREAK_7_DAYS: "STREAK_7_DAYS",
  STREAK_30_DAYS: "STREAK_30_DAYS",
  STREAK_100_DAYS: "STREAK_100_DAYS",
  FIRST_GOAL_ACHIEVED: "FIRST_GOAL_ACHIEVED",
  EARLY_BIRD: "EARLY_BIRD", // For morning workouts
  NIGHT_OWL: "NIGHT_OWL", // For evening workouts
  WEEKEND_WARRIOR: "WEEKEND_WARRIOR", // For consistent weekend activities
};

// Achievement configurations with names and Lucide React icon names
const ACHIEVEMENT_CONFIG = {
  [ACHIEVEMENT_TYPES.FIRST_TRAINING]: {
    name: "First Training Complete!",
    icon: "Trophy", // Trophy icon for first achievement
  },
  [ACHIEVEMENT_TYPES.COMPLETE_TRAINING_PLAN]: {
    name: "Training Plan Master",
    icon: "Award", // Award icon for completion
  },
  [ACHIEVEMENT_TYPES.STREAK_7_DAYS]: {
    name: "7 Workout Champion",
    icon: "Flame", // Flame icon for streaks
  },
  [ACHIEVEMENT_TYPES.STREAK_30_DAYS]: {
    name: "30 Day Dedication",
    icon: "FlameKindling", // Growing flame for longer streak
  },
  [ACHIEVEMENT_TYPES.STREAK_100_DAYS]: {
    name: "100 Day Legend",
    icon: "Medal", // Medal for highest streak
  },
  [ACHIEVEMENT_TYPES.FIRST_GOAL_ACHIEVED]: {
    name: "Goal Crusher",
    icon: "Target", // Target icon for goals
  },
  [ACHIEVEMENT_TYPES.EARLY_BIRD]: {
    name: "Early Bird",
    icon: "Sunrise", // Sunrise for morning workouts
  },
  [ACHIEVEMENT_TYPES.NIGHT_OWL]: {
    name: "Night Owl",
    icon: "Moon", // Moon for night workouts
  },
  [ACHIEVEMENT_TYPES.WEEKEND_WARRIOR]: {
    name: "Weekend Warrior",
    icon: "Swords", // Crossed swords for warrior theme
  },
};

//Schema for an achievement earned by a user
const achievementSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: Object.values(ACHIEVEMENT_TYPES),
    required: true,
  },
  //Lucide React icon name
  icon: {
    type: String,
    required: true,
    description: "Name of the Lucide React icon component",
  },
  achievedAt: {
    type: Date,
    required: true,
  },
  //====Relationships====
  //Link to the user who earned the achievement (required)
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
});

// Static method to get achievement configuration
achievementSchema.statics.getConfig = function (type) {
  return ACHIEVEMENT_CONFIG[type];
};

// Static method to get all achievement configurations
achievementSchema.statics.getAllConfigs = function () {
  return ACHIEVEMENT_CONFIG;
};

//Export the model and types for use in other parts of the application
export const AchievementTypes = ACHIEVEMENT_TYPES;
export const AchievementConfigs = ACHIEVEMENT_CONFIG;
export default mongoose.model("Achievement", achievementSchema);
