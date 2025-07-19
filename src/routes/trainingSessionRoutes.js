import express from 'express';
import { verifyToken } from '../middleware/verifyToken.js';
import { updateSession } from '../controllers/trainingSessionController.js';

const router = express.Router();

// Require authentication for all routes
router.use(verifyToken);

// Update a training session (e.g., mark as completed)
router.put("/:id", updateSession);

export default router;