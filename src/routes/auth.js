import express from 'express';
import { loginWithPassword, registerWithPassword } from '../controllers/authController.js';

const router = express.Router();

router.post('/login', loginWithPassword);
router.post('/register', registerWithPassword);

export default router;