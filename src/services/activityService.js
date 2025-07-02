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

export const deleteActivity = async (activityId, userId) => {
    try {
        console.log('Deleting activity:', activityId, 'for user:', userId);
        
        // Find activity and ensure it belongs to the user
        const activity = await Activity.findOne({ _id: activityId, user: userId });
        
        if (!activity) {
            throw {
                message: "Activity not found or you don't have permission to delete it",
                code: "ACTIVITY_NOT_FOUND"
            };
        }
        
        // Delete the activity
        await Activity.findByIdAndDelete(activityId);
        console.log('Activity deleted successfully:', activityId);
        
        return { success: true, message: "Activity deleted successfully" };
    } catch (err) {
        console.error('Error deleting activity:', err);
        throw {
            message: err.message || "Failed to delete activity",
            code: err.code || "ACTIVITY_DELETE_ERROR"
        };
    }
};

export const updateActivity = async (activityId, userId, updateData) => {
    try {
        console.log('Updating activity:', { activityId, userId, updateData });
        
        // Find activity and ensure it belongs to the user
        const activity = await Activity.findOne({ _id: activityId, user: userId });
        console.log('Found activity:', activity);
        
        if (!activity) {
            throw {
                message: "Activity not found or you don't have permission to update it",
                code: "ACTIVITY_NOT_FOUND"
            };
        }

        // Only allow updating if activity was manually created
        if (activity.dataSource !== Sources.MANUALLY) {
            throw {
                message: "Cannot update activities from external sources",
                code: "ACTIVITY_UPDATE_FORBIDDEN"
            };
        }

        // Ensure dates are properly formatted
        const formattedUpdateData = {
            ...updateData,
            startTime: new Date(updateData.startTime),
            endTime: new Date(updateData.endTime),
            lastUpdate: new Date()
        };

        // Update the activity
        const updatedActivity = await Activity.findByIdAndUpdate(
            activityId,
            { $set: formattedUpdateData },
            { new: true, runValidators: true }
        );
        console.log('Activity updated:', updatedActivity);

        return updatedActivity;
    } catch (err) {
        console.error('Error updating activity:', err);
        throw {
            message: err.message || "Failed to update activity",
            code: err.code || "ACTIVITY_UPDATE_ERROR"
        };
    }
}; 