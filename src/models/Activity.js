import mongoose from "mongoose";
import { ActivityTypes } from "./TrainingSession.js";
const { Schema } = mongoose;

//Enum representing the different sources of activities
const Source = {
    STRAVA: 'STRAVA',
    MANUALLY: 'MANUALLY'
};

//Schema representing a logged fitness activity
const activitySchema = new Schema({
    //Type of activity (running, cycling, swimming)
    type: {
        type: String,
        enum: Object.values(ActivityTypes),
        required: true,
    },
    startTime: {
        type: Date,    
        required: true,
    },
    //End time of the activity, must be after start time
    endTime: {
        type: Date,    
        required: true,
        validate: {
            validator: function(value) {
                // For updates, this.startTime might not be available
                const startTime = this.startTime || this.getUpdate().$set.startTime;
                return new Date(startTime) < new Date(value);
            },
            message: 'End time must be after start time'
        }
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
    //Source of the activity (Strava or manually logged)
    dataSource: {
        type: String,
        enum: Object.values(Source),
        required: true,
    },
    //Timestamp of the last snyc/update of the activity
    lastUpdate: {
        type: Date,    
        required: true,
    },
    //Optional route polyline
    route: {
        type: String
    },
    //====Relationships====
    //Link to the user who performed the activity (required)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    //Link to the training session this activity belongs to (optional)
    trainingSession: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingSession'
    }
});

//Export the enum and the model for use in other parts of the application
export const Sources = Source;
export default mongoose.model("Activity", activitySchema); 