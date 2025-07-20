import express from 'express';
import { getTrainingPlans, generateTrainingPlan, exportTrainingPlanICS, getNextTrainingSession, updateTrainingPlan } from '../controllers/trainingPlanController.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyPremium, verifyPlanRestriction } from '../middleware/verifyPremium.js';

const router = express.Router();

// Protected routes - require authentication
router.use(verifyToken);

//Get the training plan for the user
router.get('/', getTrainingPlans);

//Export the training plan to an ICS file
router.get('/export-ics', verifyPremium, exportTrainingPlanICS)

//Generate a training plan for the user
router.post('/generate', verifyPlanRestriction, generateTrainingPlan);

//Get the next training session for the user
router.get('/next-session', getNextTrainingSession);

//Update the training plan for the user
router.put('/', updateTrainingPlan);

export default router; 