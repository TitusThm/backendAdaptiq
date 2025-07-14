import express from 'express';
import { exchangeToken } from '../controllers/stravaController.js';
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
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    res.status(200).json({ 'hub.challenge': challenge });
  } else {
    res.sendStatus(403);
  }
});

router.post('/webhook', async (req, res) => {
  // Always respond 200 immediately <- requirement from the strava api
  res.status(200).json({ received: true });

  // Do the processing in the background
  try {
    const object_type = req.body.object_type;
    if (object_type !== 'activity') return;

    const activityId = req.body.object_id;
    const athleteId = req.body.owner_id;

    const authProvider = await AuthProvider.findOne(
      { provider_id: athleteId, provider: 'STRAVA' }
    );
    if (!authProvider) {
      console.log("No auth provider found");
      return;
    }

    let accessToken = authProvider.accessToken;
    const accessTokenExpired = (authProvider.expiresAt < new Date());
    let activity;

    try {
      if (accessTokenExpired) {
        const refreshToken = authProvider.refreshToken;
        let response;
        try {
          response = await axios.post(stravaConfig.authUrl, {
            client_id: stravaConfig.clientId,
            client_secret: stravaConfig.clientSecret,
            grant_type: "refresh_token",
            refresh_token: refreshToken,
          });
        } catch (actError) {
          console.error('Failed to fetch new access token from Strava:', actError.message);
          return;
        }

        const { access_token, refresh_token, expires_at, athlete } = response.data;
        accessToken = access_token;

        await AuthProvider.findOneAndUpdate(
          { provider_id: athleteId, provider: 'STRAVA' },
          { 
            accessToken: access_token,
            refreshToken: refresh_token,
            expiresAt: expires_at ? new Date(expires_at * 1000) : undefined, 
            provider_id: athleteId,
          },
          { upsert: true, new: true }
        );
      } 

      const activity_url = `${stravaConfig.singleActivitiesUrl}/${activityId}?include_all_efforts=`;
      activity = await axios.get(activity_url, {
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

    } catch (actError) {
        // Log the error message
        console.error('Failed to fetch activity from Strava:', actError.message);
      return;
    }

    const existing = await Activity.findOne({ stravaID: activity.data.id, user: authProvider.user });
    if (existing) {
      return;
    }

    const newActivity = {
      type: mapStravaType(activity.data.type),
      startTime: new Date(activity.data.start_date),
      endTime: new Date(activity.data.start_date_local).getTime() + (activity.data.elapsed_time * 1000),
      distance: activity.data.distance,
      duration: activity.data.elapsed_time,
      totalElevationGain: activity.data.total_elevation_gain,
      averageSpeed: activity.data.average_speed,
      calories: activity.data.calories,
      name: activity.data.name,
      averageHeartRate: activity.data.average_heartrate,
      stravaID: activity.data.id,
      dataSource: Sources.STRAVA,
      lastUpdate: new Date(),
      route: activity.data.map?.summary_polyline || null,
      user: authProvider.user,
    };

    try {
      await Activity.create(newActivity);
    } catch (err) {
      console.error('Error saving activity:', err.message);
    }
  } catch (err) {
    console.error('Strava webhook error:', err.message);
  }
});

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
