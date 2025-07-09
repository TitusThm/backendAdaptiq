import * as activityService from "../services/activityService.js";

export const createActivity = async (req, res) => {
    try {
        // Add the authenticated user's ID to the activity data
        const activityData = {
            ...req.body,
            user: req.user.sub
        };

        const activity = await activityService.createActivity(activityData);
        
        // Convert Mongoose document to plain object and preserve autoMatchResult
        const responseData = activity.toObject ? activity.toObject() : activity;
        if (activity.autoMatchResult) {
            responseData.autoMatchResult = activity.autoMatchResult;
        }
        
        res.status(201).json(responseData);
    } catch (error) {
        console.error('Detailed error in createActivity:', error);
        res.status(500).json({
            message: error.message || 'Failed to create activity',
            code: error.code || 'ACTIVITY_CREATION_ERROR',
            details: error.stack
        });
    }
};

export const getUserActivities = async (req, res) => {
    try {
        const activities = await activityService.getUserActivities(req.user.sub);
        res.json(activities);
    } catch (error) {
        console.error('Error fetching activities:', error);
        res.status(400).json({
            message: error.message || 'Failed to fetch activities',
            code: error.code || 'ACTIVITY_FETCH_ERROR'
        });
    }
};

export const deleteActivity = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.sub;

        console.log('Delete activity request - ID:', id, 'User:', userId);

        const result = await activityService.deleteActivity(id, userId);
        
        res.status(200).json(result);
    } catch (error) {
        console.error('Error deleting activity:', error);
        
        const statusCode = error.code === 'ACTIVITY_NOT_FOUND' ? 404 : 500;
        
        res.status(statusCode).json({
            message: error.message || 'Failed to delete activity',
            code: error.code || 'ACTIVITY_DELETE_ERROR'
        });
    }
};

export const updateActivity = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.sub;
        const updateData = req.body;

        console.log('Update activity request received:', {
            id,
            userId,
            updateData,
            headers: req.headers,
            method: req.method,
            url: req.url
        });

        const activity = await activityService.updateActivity(id, userId, updateData);
        console.log('Activity successfully updated:', activity);
        
        res.status(200).json(activity);
    } catch (error) {
        console.error('Error updating activity:', error);
        
        const statusCode = error.code === 'ACTIVITY_NOT_FOUND' ? 404 : 
                          error.code === 'ACTIVITY_UPDATE_FORBIDDEN' ? 403 : 500;
        
        res.status(statusCode).json({
            message: error.message || 'Failed to update activity',
            code: error.code || 'ACTIVITY_UPDATE_ERROR'
        });
    }
}; 