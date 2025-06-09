import Activity, { Sources } from "../models/Activity.js";

export const createActivity = async ({
    type,
    startTime,
    endTime,
    distance,
    duration,
    averageSpeed,
    name,
    user,
    dataSource = Sources.MANUALLY,
    calories = null,
    averageHeartRate = null,
    totalElevationGain = null,
    route = null,
    trainingSession = null
}) => {
    try {
        console.log('Creating activity with data:', {
            type,
            startTime,
            endTime,
            distance,
            duration,
            averageSpeed,
            name,
            user,
            dataSource,
            calories,
            averageHeartRate,
            totalElevationGain,
            route,
            trainingSession
        });

        const activity = new Activity({
            type,
            startTime,
            endTime,
            distance,
            duration,
            averageSpeed,
            name,
            user,
            dataSource,
            calories,
            averageHeartRate,
            totalElevationGain,
            route,
            trainingSession,
            lastUpdate: new Date()
        });

        console.log('Activity model created:', activity);
        
        const savedActivity = await activity.save();
        console.log('Activity saved successfully:', savedActivity);
        
        return savedActivity;
    } catch (err) {
        console.error('Error details in service:', err);
        if (err.name === 'ValidationError') {
            console.error('Validation errors:', err.errors);
            Object.keys(err.errors).forEach(key => {
                console.error(`${key}:`, err.errors[key].message);
            });
        }
        throw {
            message: err.message || "Failed to create activity",
            code: "ACTIVITY_CREATION_ERROR",
            details: err
        };
    }
};

export const getUserActivities = async (userId) => {
    try {
        const activities = await Activity.find({ user: userId })
            .sort({ startTime: -1 });
        return activities;
    } catch (err) {
        throw {
            message: err.message || "Failed to fetch activities",
            code: "ACTIVITY_FETCH_ERROR"
        };
    }
}; 