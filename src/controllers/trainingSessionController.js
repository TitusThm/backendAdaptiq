import * as trainingPlanService from '../services/trainingPlanService.js';

export const updateSession = async (req, res) => {
  try {
    const sessionId = req.params.id;
    const update = req.body;
    const userId = req.user.sub;
    
    // Call service to handle the business logic
    const result = await trainingPlanService.updateTrainingSession(sessionId, update, userId);
    
    res.json(result);
  } catch (error) {
    // Handle specific error types
    if (error.message === "Training session not found") {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === "Unauthorized to update this session") {
      return res.status(403).json({ error: error.message });
    }
    
    res.status(500).json({
      error: "Failed to update training session",
      details: error.message,
    });
  }
}; 