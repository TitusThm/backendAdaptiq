import axios from 'axios';
import stravaConfig from '../config/strava.js';
import Activity, { Sources } from '../models/Activity.js';
import AuthProvider from '../models/AuthProvider.js';
import { ActivityTypes } from '../models/TrainingSession.js';
import { matchActivityWithSession } from '../services/activityMatchingService.js';
import { saveStravaActivity, importStravaActivityFromWebhook, exchangeStravaCodeAndImportActivities } from '../services/stravaService.js';
import Notification from '../models/Notification.js';
import { addUserAuthProvider } from '../services/userService.js';

// Controller to handle Strava code exchange and activity import
export const exchangeToken = async (req, res) => {
  try {
    const { code } = req.body;
    console.log("exchange token called");
    const responseData = await exchangeStravaCodeAndImportActivities(req.user.sub, code);
    res.json(responseData);
  } catch (err) {
    console.error('Strava callback error:', err.message);
    res.status(500).json({ error: err.message || 'Error in Strava callback process' });
  }
};

// Controller to handle Strava webhook POST events
export const handleStravaWebhook = async (req, res) => {
  // Always respond 200 immediately (Strava requirement)
  res.status(200).json({ received: true });

  // Do the processing in the background
  try {
    const object_type = req.body.object_type;
    if (object_type !== 'activity') return;

    const activityId = req.body.object_id;
    const athleteId = req.body.owner_id;

    // Delegate to stravaService for full processing
    try {
      await importStravaActivityFromWebhook(athleteId, activityId);
    } catch (err) {
      console.error('Error processing Strava webhook activity:', err.message);
    }
  } catch (err) {
    console.error('Strava webhook error:', err.message);
  }
};
