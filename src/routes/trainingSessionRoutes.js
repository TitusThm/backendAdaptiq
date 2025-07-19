import express from 'express';
import TrainingSession from '../models/TrainingSession.js';
import TrainingPlan from '../models/TrainingPlan.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Require authentication for all routes
router.use(verifyToken);

// Update a training session (e.g., mark as completed)
router.put("/:id", async (req, res) => {
  try {
    const sessionId = req.params.id;
    const update = req.body;
    const userId = req.user.sub;
    
    const session = await TrainingSession.findByIdAndUpdate(sessionId, update, { new: true });
    
    if (!session) {
      return res.status(404).json({ error: "Training session not found" });
    }

    // Check if this session belongs to the authenticated user
    const trainingPlan = await TrainingPlan.findById(session.trainingPlan).populate('trainingSessions');
    if (!trainingPlan || trainingPlan.user.toString() !== userId) {
      return res.status(403).json({ error: 'Unauthorized to update this session' });
    }

    // If session was marked as completed, check if this is the last session in the plan
    if (update.completed === true && !trainingPlan.completed) {
      // Find the session with the latest scheduled date (the last session)
      const lastSession = trainingPlan.trainingSessions.reduce((latest, current) => {
        return new Date(current.scheduledDate) > new Date(latest.scheduledDate) ? current : latest;
      });

      // If the session being completed is the last session, mark the training plan as completed
      if (lastSession._id.toString() === sessionId) {
        await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { completed: true });
        console.log(`Training plan ${trainingPlan._id} marked as completed for user ${userId} - last session completed`);
        
        // Return additional flag to indicate plan completion
        return res.json({
          ...session.toObject(),
          trainingPlanCompleted: true
        });
      }
    }

    res.json(session);
  } catch (error) {
    res.status(500).json({
      error: "Failed to update training session",
      details: error.message,
    });
  }
});

export default router;