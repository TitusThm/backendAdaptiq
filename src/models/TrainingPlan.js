import mongoose from "mongoose";
const { Schema } = mongoose;

//Schema for a training plan
const trainingPlanSchema = new Schema({
    scheduledDate: {
        type: Date,
        required: true
    },
    completed: {
        type: Boolean,
        default: false
    },
    description: {
        type: String
    },
    //Streak of consecutive days of fulfilling the plan
    streak: {
        type: Number,
        default: 0,
        min: 0
    },
    //Link to the user who owns the plan (required and unique)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true // Each user can only have one training plan
    },
    //Sessions that are part of the plan (at least one required)
    trainingSessions: {
        type: [{
            type: Schema.Types.ObjectId,
            ref: 'TrainingSession'
        }],
        default: [] // Initialize as empty array
    },
    //Target goal for the plan
    goal: {
        type: Schema.Types.ObjectId,
        ref: 'Goal'
    },
    //Answers to the questionnaire
    answers: {
        type: [{
            type: Schema.Types.ObjectId,
            ref: 'Answer'
        }],
        default: []
    },
    updatedAtDate: {
        type: Date,
        required: false
    }
}, {
    timestamps: true
});

export default mongoose.model("TrainingPlan", trainingPlanSchema);
