import express from 'express';
import { getTrainingPlans, generateTrainingPlan, exportTrainingPlanICS, getNextTrainingSession, updateTrainingPlan } from '../controllers/trainingPlanController.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyPremium, verifyPlanRestriction } from '../middleware/verifyPremium.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

// Base path is already /api/training-plans from app.js/index.js
router.get('/', getTrainingPlans);
router.get('/export-ics', verifyPremium, exportTrainingPlanICS)
router.post('/generate', verifyPlanRestriction, generateTrainingPlan);
router.get('/next-session', getNextTrainingSession);
router.put('/', updateTrainingPlan);

export default router; 