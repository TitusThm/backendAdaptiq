import mongoose from "mongoose";
const { Schema } = mongoose;

const GoalType = {
    DISTANCE: 'DISTANCE',   // Total distance goal (e.g., run 100km)
    SESSION: 'SESSION',     // Number of sessions goal (e.g., complete 20 workouts)
    DURATION: 'DURATION'    // Total time goal (e.g., exercise for 1000 minutes)
};

const goalSchema = new Schema({
    type: {
        type: String,
        enum: Object.values(GoalType),
        required: true
    },
    targetValue: {
        type: Number,
        required: true
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    targetTime: {
        type: Number,  // Target time in minutes
        required: true
    },
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        unique: true  // Ensures one-to-one relationship with training plan
    }
});

// Export the enum for use in other parts of the application
export const GoalTypes = GoalType;

export default mongoose.model("Goal", goalSchema);
