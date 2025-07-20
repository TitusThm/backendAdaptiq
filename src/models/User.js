import mongoose from "mongoose";

const { Schema } = mongoose;

// Enum representing user experience levels
const ExperienceLevel = {
  BEGINNER: "BEGINNER",
  MEDIUM: "MEDIUM",
  ADVANCED: "ADVANCED",
};

/**
 * User schema definition.
 * Represents the core user entity in the system.
 */
const userSchema = new Schema(
  {
    firstName: {
      type: String,
      required: false,
    },
    lastName: {
      type: String,
      required: false,
    },
    email: {
      type: String,
      required: false,
      unique: true,
      trim: true,
      lowercase: true,
    },
    //Experience level enum
    experience: {
      type: String,
      enum: Object.values(ExperienceLevel),
      required: false,
    },
    password_hash: {
      type: String,
      //required: true,
    },
    password_hash_createdAt: {
      type: Date,
      default: Date.now,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    //====Relationships====
    //Linked auth providers (at least one is required)
    authProviders: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "AuthProvider",
        },
      ],
      validate: [
        (array) => array.length >= 1,
        "User must have at least one auth provider",
      ],
    },
    //Achievements earned by the user
    achievements: [
      {
        type: Schema.Types.ObjectId,
        ref: "Achievement",
      },
    ],
    //Linked profile picture (optional)
    profilePicture: {
      type: Schema.Types.ObjectId,
      ref: "ProfilePicture",
    },
    //Linked stripe payment details (optional)
    stripePaymentDetails: {
      type: Schema.Types.ObjectId,
      ref: "StripePaymentDetails",
    },
    //Current training plan (optional)
    trainingPlan: {
      type: Schema.Types.ObjectId,
      ref: "TrainingPlan",
    },
    //Linked subscription (optional)
    subscription: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: false,
    },
    hasCompletedQuestionnaire: {
      type: Boolean,
      default: false,
    },
    //Privacy setting for allowing anonymous data for research
    privacy: {
      type: Boolean,
      default: false,
    },
    // Notification settings
    notifications: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Remove sensitive data when converting to JSON
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

// Static method to check if a user has completed the questionnaire
userSchema.statics.hasCompletedQuestionnaire = async function(userId) {
  try {
    const user = await this.findById(userId);
    return user ? user.hasCompletedQuestionnaire : false;
  } catch (error) {
    console.error('Error checking questionnaire completion:', error);
    return false;
  }
};

// Export both the model and enum for use in other parts of the application
export const ExperienceLevels = ExperienceLevel;
export default mongoose.model("User", userSchema);
