import mongoose from "mongoose";
const { Schema } = mongoose;

//Enum representing the supported activity types
const ActivityType = {
    RUNNING: 'RUNNING',
    CYCLING: 'CYCLING',
    SWIMMING: 'SWIMMING'
};

//Enum representing the heart rate zones
const HeartRateZone = {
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
    //Planned intensity level enum
    intensity: {
        type: String,
        enum: Object.values(HeartRateZone),
        required: true
    },
    description: {
        type: String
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
});

//Export both the model and enum for use in other parts of the application
export const ActivityTypes = ActivityType;
export const HeartRateZones = HeartRateZone;

export default mongoose.model("TrainingSession", trainingSessionSchema); 