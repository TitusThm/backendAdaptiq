import express from 'express';
import { submitAnswers, getTrainingPlanAnswers } from '../controllers/answerController.js';

const router = express.Router();

// Submit answers for a training plan
router.post('/answers', submitAnswers);

// Get answers for a training plan
router.get('/answers', getTrainingPlanAnswers);

export default router; 