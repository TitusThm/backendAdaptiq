import mongoose from "mongoose";
const { Schema } = mongoose;

//Enum representing the different types of goals
const GoalType = {
    DISTANCE: 'DISTANCE',   // Total distance goal (e.g., run 100km)
    SESSION: 'SESSION',     // Number of sessions goal (e.g., complete 20 workouts)
    DURATION: 'DURATION'    // Total time goal (e.g., exercise for 1000 minutes)
};

//Schema for a goal
const goalSchema = new Schema({
    //Type of goal (distance, session, duration)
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
        type: Number
    },
    //====Relationships====
    //Link to the training plan this goal belongs to (required), ensures one-to-one relationship
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        unique: true  
    }
});

// Export the enum and the model for use in other parts of the application
export const GoalTypes = GoalType;

export default mongoose.model("Goal", goalSchema);
