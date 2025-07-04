import express from 'express';
import { getTrainingPlans, generateTrainingPlan, exportTrainingPlanICS, getNextTrainingSession } from '../controllers/trainingPlanController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

// Base path is already /api/training-plans from app.js/index.js
router.get('/', getTrainingPlans);
router.get('/export-ics', exportTrainingPlanICS)
router.post('/generate', generateTrainingPlan);
router.get('/next-session', getNextTrainingSession);

export default router; 