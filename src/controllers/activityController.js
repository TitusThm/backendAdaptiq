import * as activityService from "../services/activityService.js";

// Creates a new activity and tries to auto-match it with training sessions
export const createActivity = async (req, res) => {
  try {
    // Add the authenticated user's ID to the activity data
    const activityData = {
      ...req.body,
      user: req.user.sub,
    };

    const { activity, autoMatchResult } = await activityService.createActivity(
      activityData
    );
    
    // logging
    console.info(`Activity created with ID: ${activity._id}`);
    
    // Convert Mongoose document to plain object and add autoMatchResult
    const responseData = activity.toObject ? activity.toObject() : activity;
    if (autoMatchResult) {
      responseData.autoMatchResult = autoMatchResult;
    }

    res.status(201).json(responseData);
  } catch (error) {
    console.error(`Error creating activity: ${error.message}`);
    res.status(500).json({
      message: error.message || "Failed to create activity",
      code: error.code || "ACTIVITY_CREATION_ERROR",
      details: error.stack,
    });
  }
};

// Gets all activities for the logged-in user
export const getUserActivities = async (req, res) => {
  try {
    const activities = await activityService.getUserActivities(req.user.sub);
    console.info(`Retrieved activities for user`);
    res.json(activities);
  } catch (error) {
    console.error(`Error fetching activities: ${error.message}`);
    res.status(400).json({
      message: error.message || "Failed to fetch activities",
      code: error.code || "ACTIVITY_FETCH_ERROR",
    });
  }
};

// Deletes an activity if it belongs to the user
export const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.sub;

    console.info(`Attempting to delete activity: ${id}`);

    const result = await activityService.deleteActivity(id, userId);

    res.status(200).json(result);
  } catch (error) {
    console.error(`Error deleting activity ${req.params.id}: ${error.message}`);

    const statusCode = error.code === "ACTIVITY_NOT_FOUND" ? 404 : 500;

    res.status(statusCode).json({
      message: error.message || "Failed to delete activity",
      code: error.code || "ACTIVITY_DELETE_ERROR",
    });
  }
};

// Updates an activity's details - checks if user owns the activity first
export const updateActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.sub;
    const updateData = req.body;

    console.info(`Attempting to update activity: ${id}`);

    const activity = await activityService.updateActivity(
      id,
      userId,
      updateData
    );
    console.info(`Activity ${id} successfully updated`);

    res.status(200).json(activity);
  } catch (error) {
    console.error(`Error updating activity ${req.params.id}: ${error.message}`);

    const statusCode =
      error.code === "ACTIVITY_NOT_FOUND"
        ? 404
        : error.code === "ACTIVITY_UPDATE_FORBIDDEN"
        ? 403
        : 500;

    res.status(statusCode).json({
      message: error.message || "Failed to update activity",
      code: error.code || "ACTIVITY_UPDATE_ERROR",
    });
  }
};
