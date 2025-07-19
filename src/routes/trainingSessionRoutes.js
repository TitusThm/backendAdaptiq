import express from "express";
import TrainingSession from "../models/TrainingSession.js";
import TrainingPlan from "../models/TrainingPlan.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// Require authentication for all routes
router.use(verifyToken);

// Update a training session (e.g., mark as completed)
router.put("/:id", async (req, res) => {
  try {
    const sessionId = req.params.id;
    const update = req.body;

    const session = await TrainingSession.findByIdAndUpdate(sessionId, update, {
      new: true,
    });

    if (!session) {
      return res.status(404).json({ error: "Training session not found" });
    }

    // If the session is completed, check if it's the last session of the training plan
    let trainingPlan = null;
    if (session.completed) {
      console.log("Session completed");
      const lastSession = await TrainingSession.findOne({
        user: req.user.sub,
      }).sort({ scheduledDate: -1 });
      if (lastSession === session) {
        console.log("Last session completed");
        trainingPlan = await TrainingPlan.findOne({ user: req.user.sub });
        if (trainingPlan) {
          // If the training plan exists, mark it as completed
          trainingPlan.completed = true;
          await trainingPlan.save();
        }
      }
    }

    res.json({ session, trainingPlan: trainingPlan });
  } catch (error) {
    res.status(500).json({
      error: "Failed to update training session",
      details: error.message,
    });
  }
});

export default router;
