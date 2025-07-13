import express from 'express';
import { exchangeToken } from '../controllers/stravaController.js';
import { verifyToken } from '../middleware/verifyToken.js';
import AuthProvider from '../models/AuthProvider.js';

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

router.post('/strava/webhook', async (req, res) => {
  try {
    const object_type = req.body.object_type;
    if (object_type !== 'activity') {
      return res.status(200).json({ message: 'Not an activity event' });
    }

    // Step 1. Get activity and athlete id from post request in the object_id and owner_id
    const activityId = req.body.object_id;
    const athleteId = req.body.owner_id;

    // Step 2. Get access token from auth provider for the respective athlete
    const authProvider = await AuthProvider.findOne(
      { provider_id: athleteId, provider: 'STRAVA' }
    );
    
    if (!authProvider) {
      console.log("No auth provider found");
      return res.status(404).json({ error: "No auth provider found for this athlete" });
    }
    const accessToken = authProvider.accessToken;

    // Step 3. Get additional information about the respective activity from the Strava activities API
    let activity;
    try {
      activity = await axios.get(`${stravaConfig.activitiesUrl}/${activityId}?include_all_efforts=false`, {
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (actError) {
      console.error('Failed to fetch activity from Strava');
      console.error('Error:', actError.message);
      if (actError.response) {
        console.error('Response status:', actError.response.status);
        console.error('Response data:', JSON.stringify(actError.response.data, null, 2));
      } else if (actError.request) {
        console.error('No response received from Strava');
      }
      return res.status(500).json({ error: 'Failed to fetch activity from Strava' });
    }

    // Step 4. Write activity into database
    // 1. Check if activity already exists
    const existing = await Activity.findOne({ stravaID: activity.data.id, user: authProvider.user });
    if (existing) {
      return res.status(200).json({ message: 'Activity already exists' });
    }

    // 2. Map Strava fields to your schema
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

    // 3. Save the activity
    try {
      const savedActivity = await Activity.create(newActivity);
      return res.status(201).json({ message: 'Activity saved', activity: savedActivity });
    } catch (err) {
      console.error('Error saving activity:', err.message);
      return res.status(500).json({ error: 'Failed to save activity' });
    }
  } catch (err) {
    console.error('Strava webhook error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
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
