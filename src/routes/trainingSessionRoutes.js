import express from 'express';
import TrainingSession from '../models/TrainingSession.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Require authentication for all routes
router.use(verifyToken);

// Update a training session (e.g., mark as completed)
router.put('/:id', async (req, res) => {
  try {
    console.log('=== Training Session UPDATE ===');
    console.log('Session ID:', req.params.id);
    console.log('Update data:', req.body);
    
    const sessionId = req.params.id;
    const update = req.body; // e.g., { completed: true }
    
    console.log('Finding session with ID:', sessionId);
    const session = await TrainingSession.findByIdAndUpdate(sessionId, update, { new: true });
    
    if (!session) {
      console.log('Session not found!');
      return res.status(404).json({ error: 'Training session not found' });
    }
    
    console.log('Session updated successfully:', session);
    res.json(session);
  } catch (error) {
    console.log('Error updating session:', error);
    res.status(500).json({ error: 'Failed to update training session', details: error.message });
  }
});

export default router;