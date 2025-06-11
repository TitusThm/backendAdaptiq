import express from 'express';
import { submitAnswers, getTrainingPlanAnswers } from '../controllers/answerController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Submit answers for a training plan
router.post('/answers', verifyToken, submitAnswers);

// Get answers for a training plan
router.get('/answers', verifyToken, getTrainingPlanAnswers);

export default router; 