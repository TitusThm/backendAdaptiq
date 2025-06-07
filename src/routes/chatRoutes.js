import express from 'express';
import { generateChatResponse } from '../controllers/chatController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

router.post('/generate', verifyToken, generateChatResponse);

export default router; 