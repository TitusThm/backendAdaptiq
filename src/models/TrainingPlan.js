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
    //Sessions that are part of the plan
    trainingSessions: {
        type: [{
            type: Schema.Types.ObjectId,
            ref: 'TrainingSession'
        }],
        default: []
    },
    //Link to the user who owns the plan (required)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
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
    }
}, {
    timestamps: true
});

// Add a post-save hook to create default relationships if they don't exist
trainingPlanSchema.post('save', async function(doc) {
    try {
        const Goal = mongoose.model('Goal');
        const TrainingSession = mongoose.model('TrainingSession');
        const Answer = mongoose.model('Answer');

        // Create goal if it doesn't exist
        if (!doc.goal) {
            const goal = new Goal({
                type: 'DURATION',
                targetValue: 30,
                startDate: doc.scheduledDate,
                endDate: new Date(doc.scheduledDate.getTime() + (30 * 24 * 60 * 60 * 1000)),
                targetTime: 30,
                trainingPlan: doc._id
            });
            await goal.save();
            doc.goal = goal._id;
        }

        // Create training session if none exist
        if (doc.trainingSessions.length === 0) {
            const session = new TrainingSession({
                type: doc.type,
                duration: doc.duration,
                scheduledDate: doc.scheduledDate,
                intensity: HeartRateZones.ZONE2,
                description: doc.description,
                trainingPlan: doc._id
            });
            await session.save();
            doc.trainingSessions = [session._id];
        }

        // Create default answer if none exist
        if (doc.answers.length === 0) {
            const answer = new Answer({
                question: 'workoutFrequency',
                answer: '3-4',
                trainingPlan: doc._id
            });
            await answer.save();
            doc.answers = [answer._id];
        }

        // Save the document if any changes were made
        if (doc.isModified()) {
            await doc.save({ validateBeforeSave: false });
        }
    } catch (error) {
        console.error('Error in post-save hook:', error);
    }
});

//Export the model
export default mongoose.model("TrainingPlan", trainingPlanSchema);
