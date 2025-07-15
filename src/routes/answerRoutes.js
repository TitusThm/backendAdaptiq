import express from 'express';
import { submitAnswers, checkUserAnswers, getUserAnswers } from '../controllers/answerController.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyQuestionnaireUpdate } from '../middleware/verifyPremium.js';

const router = express.Router();

// Get user's answers
router.get('/answers/user', verifyToken, getUserAnswers);

// Check if user has completed questionnaire
router.get('/answers/check-completion', verifyToken, checkUserAnswers);

// Submit answers for a training plan
router.post('/answers', verifyToken, verifyQuestionnaireUpdate, submitAnswers);

export default router; 