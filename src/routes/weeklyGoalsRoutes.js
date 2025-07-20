import express from 'express';
import { getUserWeeklyGoals, updateSessionCompletion } from '../controllers/weeklyGoalsController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

//Get user's weekly goals and progress
router.get('/', getUserWeeklyGoals);

export default router; 