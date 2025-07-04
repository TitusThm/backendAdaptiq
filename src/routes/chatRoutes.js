import express from 'express';
import { generateChatResponse } from '../controllers/chatController.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyPremium } from '../middleware/verifyPremium.js';

const router = express.Router();

// Protect chat generation with both authentication AND premium subscription
router.post('/generate', verifyToken, verifyPremium, generateChatResponse);

export default router; 