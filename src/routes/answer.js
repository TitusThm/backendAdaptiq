import express from 'express';
import { submitAnswers, getTrainingPlanAnswers, checkUserAnswers, getUserAnswers } from '../controllers/answerController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

// Get user's answers
router.get('/answers/user', verifyToken, getUserAnswers);

// Check if user has completed questionnaire
router.get('/answers/check-completion', verifyToken, checkUserAnswers);

// Submit answers for a training plan
router.post('/answers', verifyToken, submitAnswers);

// Get answers for a training plan
router.get('/answers', verifyToken, getTrainingPlanAnswers);

export default router; 