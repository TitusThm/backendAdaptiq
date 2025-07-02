import mongoose from "mongoose";
const { Schema } = mongoose;

//Enum representing the different types of goals
const GoalType = {
    MARATHON: 'MARATHON',           // Marathon event
    HALF_MARATHON: 'HALF_MARATHON', // Half marathon event
    TRIATHLON: 'TRIATHLON',         // Triathlon event
    SWIMMING_EVENT: 'SWIMMING_EVENT', // Swimming event
    CYCLING_EVENT: 'CYCLING_EVENT',   // Cycling event
    GENERAL_FITNESS: 'GENERAL_FITNESS' // General fitness goal
};

//Schema for a goal
const goalSchema = new Schema({
    //Type of goal (see GoalType enum)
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
        type: String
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
