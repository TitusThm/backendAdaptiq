import express from 'express';
import { getTrainingPlans, createTrainingPlan, exportTrainingPlan } from '../controllers/trainingPlanController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

// Base path is already /api/training-plans from app.js/index.js
router.get('/', getTrainingPlans);
router.post('/', createTrainingPlan);
router.get('/export', exportTrainingPlan);

export default router; 