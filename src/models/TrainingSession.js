import mongoose from "mongoose";
const { Schema } = mongoose;

//Enum representing the supported activity types
export const ActivityType = {
    RUNNING: 'RUNNING',
    CYCLING: 'CYCLING',
    SWIMMING: 'SWIMMING',
    MULTI_SPORT: 'MULTI_SPORT',
    REST: 'REST'
};

//Enum representing the heart rate zones
export const HeartRateZone = {
    ZONE1: 'ZONE1', // Recovery (50-60% of max HR)
    ZONE2: 'ZONE2', // Aerobic (60-70% of max HR)
    ZONE3: 'ZONE3', // Tempo (70-80% of max HR)
    ZONE4: 'ZONE4', // Threshold (80-90% of max HR)
    ZONE5: 'ZONE5'  // Maximum (90-100% of max HR)
};

//Schema for a single training session
const trainingSessionSchema = new Schema({
    //Planned activity type
    type: {
        type: String,
        enum: Object.values(ActivityType),
        required: true
    },
    title: {
        type: String,
        required: true,
        default: 'Workout'
    },
    duration: {
        type: Number, // Integer in minutes
        required: true,
        min: 1
    },
    distance: {
        type: Number, // Float in kilometers
        required: true,
        min: 0.1,
        get: v => parseFloat(v.toFixed(2)), // Round to 2 decimal places when retrieving
        set: v => parseFloat(v.toFixed(2))  // Round to 2 decimal places when saving
    },
    scheduledDate: {
        type: Date,
        required: true
    },
    completed: {
        type: Boolean,
        default: false
    },
    //Planned intensity level enum
    intensity: {
        type: String,
        enum: Object.values(HeartRateZone),
        required: true
    },
    description: {
        type: String,
        required: true
    },
    //====Relationships====
    //Link to the actual recorded activity (optional, can be null if not completed)
    activity: {
        type: Schema.Types.ObjectId,
        ref: 'Activity'
    },
    //Link to the training plan this session belongs to (required)
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        required: true
    }
}, {
    timestamps: true
});

// Pre-save middleware to ensure scheduledDate has time set to start of day
trainingSessionSchema.pre('save', function(next) {
    if (this.isModified('scheduledDate')) {
        const date = new Date(this.scheduledDate);
        date.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues
        this.scheduledDate = date;
    }
    next();
});

//Export both the model and enums
export const ActivityTypes = ActivityType;
export const HeartRateZones = HeartRateZone;
export default mongoose.model("TrainingSession", trainingSessionSchema); 