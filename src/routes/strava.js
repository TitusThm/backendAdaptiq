import express from "express";
import {
  exchangeToken,
  handleStravaWebhook,
  disconnectStravaController,
} from "../controllers/stravaController.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

/**
 * Strava routes:
 * - /test: Simple test endpoint (for development)
 * - /callback: Handles Strava OAuth callback (unprotected, used only if Strava redirects directly to backend)
 * - /exchange: Handles frontend-initiated Strava code exchange (protected, recommended)
 */

// Test route to verify router is working (for development only)
router.get("/test", (req, res) => {
  res.json({ message: "Strava router is working" });
});

const VERIFY_TOKEN = process.env.SRAVA_WEBHOOK_VERIFY;

// Strava webhook verification endpoint (GET)
// Strava calls this when you register a webhook to verify your server.
// Responds with the challenge if the verify token matches.
router.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    res.status(200).json({ "hub.challenge": challenge });
  } else {
    res.sendStatus(403);
  }
});

// Strava webhook event receiver (POST)
// Strava sends activity events here. Always responds 200 immediately.
// Actual processing is handled asynchronously in the controller.
router.post("/webhook", handleStravaWebhook);

// Protected endpoint for exchanging Strava code for activities
// The frontend should call this endpoint with the code and a valid JWT
router.post("/exchange", verifyToken, exchangeToken);

router.delete("/disconnect", verifyToken, disconnectStravaController);

export default router;
