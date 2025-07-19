import axios from 'axios';
import stravaConfig from '../config/strava.js';
import Activity, { Sources } from '../models/Activity.js';
import AuthProvider from '../models/AuthProvider.js';
import { ActivityTypes } from '../models/TrainingSession.js';
import { matchActivityWithSession } from '../services/activityMatchingService.js';
import { saveStravaActivity, importStravaActivityFromWebhook } from '../services/stravaService.js';
import Notification from '../models/Notification.js';
import { addUserAuthProvider } from '../services/userService.js';

// Controller to handle Strava code exchange and activity import
export const exchangeToken = async (req, res) => {
  try {
    // 1. Get the Strava authorization code from the request body (sent by frontend)
    const { code } = req.body;
    console.log("exchange token called")

    // 2. Exchange the code for Strava access and refresh tokens
    const response = await axios.post(stravaConfig.authUrl, {
      client_id: stravaConfig.clientId,
      client_secret: stravaConfig.clientSecret,
      code,
      grant_type: 'authorization_code'
    });

    const { access_token, refresh_token, expires_at, athlete } = response.data;

    const newAuthProvider = await AuthProvider.findOneAndUpdate(
      { user: req.user.sub, provider: 'STRAVA' },
      { 
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: expires_at ? new Date(expires_at * 1000) : undefined, 
        provider_id: athlete?.id,
      },
      { upsert: true, new: true }
    );

    // 3. Fetch the user's activities from Strava using the access token
    let activities;
    try {
      activities = await axios.get(stravaConfig.activitiesUrl, {
        headers: { 
          'Authorization': `Bearer ${access_token}`,
          'Content-Type': 'application/json'
        }
      });
    // Handle errors from Strava API
    } catch (actError) {
      console.error('Failed to fetch activities from Strava');
      console.error('Error:', actError.message);
      if (actError.response) {
        console.error('Response status:', actError.response.status);
        console.error('Response data:', JSON.stringify(actError.response.data, null, 2));
      } else if (actError.request) {
        console.error('No response received from Strava');
      }
      return res.status(500).json({ error: 'Failed to fetch activities from Strava' });
    }

    // 4. Check if activities data was received
    if (!activities || !activities.data) {
      return res.status(500).json({ error: 'No activities data received from Strava' });
    }

    // Track matched sessions for response
    const matchedSessions = [];

    // 5. Save each activity to the database, mapping Strava fields to "activity" schema
    for (const act of activities.data) {
      if (["Run", "Ride", "Swim"].includes(act.type)) {
  
        try {
          const savedActivity = await saveStravaActivity(act, req.user.sub);

          
          // Auto-match Strava activities with training sessions
          try {
            const matchResult = await matchActivityWithSession(savedActivity, req.user.sub);
            if (matchResult?.matched) {
              console.log(`Matched Strava activity "${act.name}" with training session:`, matchResult);
              // Create persistent notification in database
              await Notification.createAutoMatchNotification(req.user.sub, matchResult);
              matchedSessions.push(matchResult); // For frontend notification
            }
          } catch (matchError) {
            console.error('Error during automatic session matching for Strava activity:', matchError);
            // Don't fail import if matching fails
          }
        } catch (err) {
          console.error('Error saving activity:', err.message);
        }
      }
      }

    // 6. Respond to the frontend with a success message and any matched sessions
    const responseData = { 
      success: true, 
      message: "Strava activities imported",
      matchedSessions: matchedSessions.length > 0 ? matchedSessions : undefined
    };
    res.json(responseData);
  } catch (err) {
    console.error('Strava callback error:', err.message);
    res.status(500).json({ error: 'Error in Strava callback process' });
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
