import mongoose from "mongoose";
const { Schema } = mongoose;

const ActivityType = {
    RUNNING: 'RUNNING',
    CYCLING: 'CYCLING',
    SWIMMING: 'SWIMMING'
};

const HeartRateZone = {
    ZONE1: 'ZONE1', // Recovery (50-60% of max HR)
    ZONE2: 'ZONE2', // Aerobic (60-70% of max HR)
    ZONE3: 'ZONE3', // Tempo (70-80% of max HR)
    ZONE4: 'ZONE4', // Threshold (80-90% of max HR)
    ZONE5: 'ZONE5'  // Maximum (90-100% of max HR)
};

const trainingSessionSchema = new Schema({
    type: {
        type: String,
        enum: Object.values(ActivityType),
        required: true
    },
    duration: {
        type: Number, // Integer in minutes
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
        enum: Object.values(HeartRateZone),
        required: true
    },
    description: {
        type: String
    },
    activity: {
        type: Schema.Types.ObjectId,
        ref: 'Activity'
    },
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        required: true
    }
});

// Export the enums for use in other parts of the application
export const ActivityTypes = ActivityType;
export const HeartRateZones = HeartRateZone;

export default mongoose.model("TrainingSession", trainingSessionSchema); 