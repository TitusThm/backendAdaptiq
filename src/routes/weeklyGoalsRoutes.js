import express from 'express';
import { getUserWeeklyGoals, updateSessionCompletion } from '../controllers/weeklyGoalsController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

/**
 * Weekly Goals Routes
 * 
 * GET /api/weekly-goals - Get user's weekly goals and progress
 * PUT /api/weekly-goals/session/:sessionId - Update session completion status
 */

// GET /api/weekly-goals - Get user's weekly goals and progress
router.get('/', getUserWeeklyGoals);

// PUT /api/weekly-goals/session/:sessionId - Update session completion status
router.put('/session/:sessionId', updateSessionCompletion);

export default router; 