import mongoose from "mongoose";
import { ActivityTypes, HeartRateZones } from "./TrainingSession.js";
const { Schema } = mongoose;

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
    intensity: {
        type: String,
        enum: Object.values(HeartRateZones),
        required: true
    },
    description: {
        type: String
    },
    streak: {
        type: Number,
        default: 0,
        min: 0
    },
    // Relationships
    trainingSessions: [{
        type: Schema.Types.ObjectId,
        ref: 'TrainingSession',
        required: true
    }],
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    goal: {
        type: Schema.Types.ObjectId,
        ref: 'Goal',
        required: true
    },
    answers: [{
        type: Schema.Types.ObjectId,
        ref: 'Answer',
        required: true
    }]
});

export default mongoose.model("TrainingPlan", trainingPlanSchema);
