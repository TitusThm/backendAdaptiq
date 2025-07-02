import express from "express";
import { createActivity, getUserActivities, deleteActivity, updateActivity } from "../controllers/activityController.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// Protect all routes with JWT authentication
router.use(verifyToken);

// Create a new activity
router.post("/", createActivity);

// Get all activities for the authenticated user
router.get("/", getUserActivities);

// Update an activity by ID
router.put("/:id", updateActivity);

// Delete an activity by ID
router.delete("/:id", deleteActivity);

export default router; 