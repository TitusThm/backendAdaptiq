import express from 'express';
import { getTrainingPlans, createTrainingPlan, exportTrainingPlan, generateTrainingPlan } from '../controllers/trainingPlanController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

// Base path is already /api/training-plans from app.js/index.js
router.get('/', getTrainingPlans);
router.post('/', createTrainingPlan);
router.get('/export', exportTrainingPlan);
router.post('/generate', generateTrainingPlan);

export default router; 