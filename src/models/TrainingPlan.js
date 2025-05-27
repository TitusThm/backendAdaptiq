import mongoose from "mongoose";
import { ActivityTypes, HeartRateZones } from "./TrainingSession.js";
const { Schema } = mongoose;

//Schema for a training plan
const trainingPlanSchema = new Schema({
    type: {
        type: String,
        enum: Object.values(ActivityTypes),
        required: true
    },
    duration: {
        type: Number, // Duration in minutes
        required: true
    },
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
    //Streak of consecutive days of fullfilling the plan
    streak: {
        type: Number,
        default: 0,
        min: 0
    },
    // ===Relationships===
    //Sessions that are part of the plan (at least one is required)
    trainingSessions: {
        type: [{
            type: Schema.Types.ObjectId,
            ref: 'TrainingSession'
        }],
        validate: [array => array.length >= 1, 'Training plan must have at least one training session']
    },
    //Link to the user who owns the plan (required)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    //Target goal for the plan (required)
    goal: {
        type: Schema.Types.ObjectId,
        ref: 'Goal',
        required: true
    },
    //Answers to the questionnaire that the user has answered (at least one is required)
    answers: {
        type: [{
            type: Schema.Types.ObjectId,
            ref: 'Answer'
        }],
        validate: [array => array.length >= 1, 'Training plan must have at least one answer']
    }
});

//Export the model
export default mongoose.model("TrainingPlan", trainingPlanSchema);
