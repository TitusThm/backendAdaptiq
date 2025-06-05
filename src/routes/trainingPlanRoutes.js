import express from 'express';
import { getTrainingPlans, createTrainingPlan } from '../controllers/trainingPlanController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

router.get('/training-plans', getTrainingPlans);
router.post('/training-plans', createTrainingPlan);

export default router; 