import express from 'express';
import TrainingSession from '../models/TrainingSession.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Require authentication for all routes
router.use(verifyToken);

// Update a training session (e.g., mark as completed)
router.put('/:id', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const update = req.body; // e.g., { completed: true }
    const session = await TrainingSession.findByIdAndUpdate(sessionId, update, { new: true });
    if (!session) {
      return res.status(404).json({ error: 'Training session not found' });
    }
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update training session', details: error.message });
  }
});

export default router;