import express from 'express';
import { exchangeToken } from '../controllers/stravaController.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();
// Protect all routes with JWT authentication

// Test route to verify router is working
router.get('/test', (req, res) => {
  console.log('Test route hit');
  res.json({ message: 'Strava router is working' });
});

// Add console log to verify this file is being loaded
console.log('Strava routes are being registered');

// NOTE: /callback is now unprotected. The frontend should handle authentication and call the backend with the code and JWT.
router.get('/callback', (req, res, next) => {
  console.log('Callback route hit:', {
    query: req.query,
    path: req.path,
    baseUrl: req.baseUrl
  });
  exchangeToken(req, res, next);
});

// Add the protected POST /exchange endpoint for Strava code exchange
router.post('/exchange', verifyToken, exchangeToken);

export default router;
