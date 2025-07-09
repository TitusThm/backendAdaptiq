import Activity, { Sources } from "../models/Activity.js";
import { matchActivityWithSession } from "./trainingPlanService.js";
import Notification from "../models/Notification.js";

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
        console.log('Creating activity:', type, name, `(${(distance/1000).toFixed(1)}km, ${Math.round(duration/60)}min)`);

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
        
        const savedActivity = await activity.save();
        console.log('Activity created successfully');
        
        // Auto-match with training sessions (best-effort, won't fail activity creation)
        try {
            const matchResult = await matchActivityWithSession(savedActivity, user);
            if (matchResult?.matched) {
                // Create persistent notification in database
                await Notification.createAutoMatchNotification(user, matchResult);
                savedActivity.autoMatchResult = matchResult; // Still include for immediate frontend response
            }
        } catch (matchError) {
            console.error('Auto-match error:', matchError.message);
            // Don't fail activity creation if matching fails
        }
        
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
        console.log('Activity deleted:', activity.name);
        
        return { success: true, message: "Activity deleted successfully" };
    } catch (err) {
        console.error('Delete error:', err.message);
        throw {
            message: err.message || "Failed to delete activity",
            code: err.code || "ACTIVITY_DELETE_ERROR"
        };
    }
};

export const updateActivity = async (activityId, userId, updateData) => {
    try {
        // Find activity and ensure it belongs to the user
        const activity = await Activity.findOne({ _id: activityId, user: userId });
        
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
        console.log('Activity updated:', activity.name);

        return updatedActivity;
    } catch (err) {
        console.error('Update error:', err.message);
        throw {
            message: err.message || "Failed to update activity",
            code: err.code || "ACTIVITY_UPDATE_ERROR"
        };
    }
};

export const getRecentActivitiesForAI = async (userId, limit = 25) => {
    try {
        const activities = await Activity.find({ user: userId })
            .sort({ startTime: -1 })
            .limit(limit)
            .select('type distance duration averageSpeed startTime name calories averageHeartRate');
        
        if (!activities || activities.length === 0) {
            return "No previous training activities found.";
        }

        // Format activities for the AI prompt
        const formattedActivities = activities.map(activity => {
            const distanceKm = (activity.distance / 1000).toFixed(2);
            const durationMin = Math.round(activity.duration / 60);
            const avgSpeedKmh = (activity.averageSpeed * 3.6).toFixed(1);
            const date = new Date(activity.startTime).toLocaleDateString('en-US');
            
            return `${date}: ${activity.type} - ${distanceKm}km in ${durationMin}min (avg speed: ${avgSpeedKmh}km/h)${
                activity.averageHeartRate ? `, avg HR: ${activity.averageHeartRate}bpm` : ''
            }${activity.calories ? `, ${activity.calories} calories` : ''}`;
        });

        return `Recent training activities (last ${activities.length} sessions):\n${formattedActivities.join('\n')}`;
    } catch (error) {
        console.error('Error fetching recent activities for AI:', error);
        return "Unable to retrieve previous training activities.";
    }
}; 