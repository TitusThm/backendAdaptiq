import express from 'express';
import { exchangeToken } from '../controllers/stravaController.js';

const router = express.Router();

// Test route to verify router is working
router.get('/test', (req, res) => {
  console.log('Test route hit');
  res.json({ message: 'Strava router is working' });
});

// Add console log to verify this file is being loaded
console.log('Strava routes are being registered');

router.get('/callback', (req, res, next) => {
  console.log('Callback route hit:', {
    query: req.query,
    path: req.path,
    baseUrl: req.baseUrl
  });
  exchangeToken(req, res, next);
});

export default router;
