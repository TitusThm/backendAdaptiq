import express from 'express';
import { exchangeToken, handleStravaWebhook } from '../controllers/stravaController.js';
import { verifyToken } from '../middleware/verifyToken.js';
import AuthProvider from '../models/AuthProvider.js';
import stravaConfig from '../config/strava.js';
import axios from 'axios';
import Activity, { Sources } from '../models/Activity.js';
import { ActivityTypes } from '../models/TrainingSession.js';

const router = express.Router();

/**
 * Strava routes:
 * - /test: Simple test endpoint (for development)
 * - /callback: Handles Strava OAuth callback (unprotected, used only if Strava redirects directly to backend)
 * - /exchange: Handles frontend-initiated Strava code exchange (protected, recommended)
 */

// Test route to verify router is working (for development only)
router.get('/test', (req, res) => {
  res.json({ message: 'Strava router is working' });
});

const VERIFY_TOKEN = "098242903874ahdw832"; 

router.get('/webhook', (req, res) => {
  console.log("webhook pinged");
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  console.log(mode);
  console.log(challenge);
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    res.status(200).json({ 'hub.challenge': challenge });
  } else {
    res.sendStatus(403);
  }
});

router.post('/webhook', handleStravaWebhook);

// Helper function to map Strava activity types to our ActivityTypes enum
function mapStravaType(stravaType) {
  const typeMap = {
    'Run': ActivityTypes.RUNNING,
    'Ride': ActivityTypes.CYCLING,
    'Swim': ActivityTypes.SWIMMING
  };
  return typeMap[stravaType] || ActivityTypes.RUNNING; // Default to RUNNING if type unknown
}

// Protected endpoint for exchanging Strava code for activities
// The frontend should call this endpoint with the code and a valid JWT
router.post('/exchange', verifyToken, exchangeToken);

export default router;
