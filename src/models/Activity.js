import mongoose from "mongoose";
import { ActivityTypes } from "./TrainingSession.js";
const { Schema } = mongoose;

const activitySchema = new Schema({
    type: {
        type: String,
        enum: Object.values(ActivityTypes),
        required: true,
    },
    startTime: {
        type: Date,    
        required: true,
    },
    endTime: {
        type: Date,    
        required: true,
    },
    distance: {
        type: Number,  
        required: true,
    },
    duration: {
        type: Number,  
        required: true,
    },
    totalElevationGain: {
        type: Number
    },
    averageSpeed: {
        type: Number,  
        required: true,
    },
    calories: {
        type: Number
    },
    name: {
        type: String,
        required: true,
    },
    averageHeartRate: {
        type: Number
    },
    stravaID: {
        type: Number
    },
    dataSource: {
        type: String,
        enum: ['STRAVA', 'MANUALLY'],
        required: true,
    },
    lastUpdate: {
        type: Date,    
        required: true,
    },
    route: {
        type: String
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    trainingSession: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingSession'
    }
});

export default mongoose.model("Activity", activitySchema); 