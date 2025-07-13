import express from 'express';
import { exchangeToken } from '../controllers/stravaController.js';
import { verifyToken } from '../middleware/verifyToken.js';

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
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log("server-side success")
    res.status(200).json({ 'hub.challenge': challenge });
  } else {
    res.sendStatus(403);
  }
});

router.post('/webhook', (req, res) => {
  const object_type = req.body.object_type;
  console.log("webhook response");
  console.log(req.body);
  console.log(object_type);
  if (object_type === 'activity') {
    res.status(200).json({'object type' : object_type});
  } else {
    res.sendStatus(403)
  }
});

// Protected endpoint for exchanging Strava code for activities
// The frontend should call this endpoint with the code and a valid JWT
router.post('/exchange', verifyToken, exchangeToken);

export default router;
