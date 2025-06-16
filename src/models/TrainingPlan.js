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
    }
}, {
    timestamps: true
});

// Pre-save middleware to ensure scheduledDate has time set to start of day
trainingPlanSchema.pre('save', function(next) {
    if (this.isModified('scheduledDate')) {
        const date = new Date(this.scheduledDate);
        date.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues
        this.scheduledDate = date;
    }
    next();
});

// Add a post-save hook to create default relationships if they don't exist
trainingPlanSchema.post('save', async function(doc) {
    try {
        const Answer = mongoose.model('Answer');

        // Create default answer if none exist
        if (doc.answers.length === 0) {
            const answer = new Answer({
                question: 'workoutFrequency',
                answer: '3-4',
                trainingPlan: doc._id,
                user: doc.user // Add the user reference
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
