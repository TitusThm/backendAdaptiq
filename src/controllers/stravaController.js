import axios from 'axios';
import stravaConfig from '../config/strava.js';
import Activity, { Sources } from '../models/Activity.js';
import AuthProvider from '../models/AuthProvider.js';
import { ActivityTypes } from '../models/TrainingSession.js';
import { matchActivityWithSession } from '../services/trainingPlanService.js';
import Notification from '../models/Notification.js';

// Controller to handle Strava code exchange and activity import
export const exchangeToken = async (req, res) => {
  try {
    // 1. Get the Strava authorization code from the request body (sent by frontend)
    const { code } = req.body;

    // 2. Exchange the code for Strava access and refresh tokens
    const response = await axios.post(stravaConfig.authUrl, {
      client_id: stravaConfig.clientId,
      client_secret: stravaConfig.clientSecret,
      code,
      grant_type: 'authorization_code'
    });

    const { access_token, refresh_token, expires_at } = response.data;
    console.log("tokens:")
    console.log(access_token);
    console.log(expires_at);

    await AuthProvider.findOneAndUpdate(
      { user: req.user.sub, provider: 'STRAVA' },
      { 
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: expires_at ? new Date(expires_at * 1000) : undefined, 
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
      console.log(act.type);
      if (["Run", "Ride", "Swim"].includes(act.type)) {

        const existing = await Activity.findOne({ stravaID: act.id, user: req.user.sub});
        if (existing) {
          // if activity already exists in database for that user do not write it into the db again
          continue
        }

        const activity = {
          type: mapStravaType(act.type),
          startTime: new Date(act.start_date),
          endTime: new Date(act.start_date_local).getTime() + (act.elapsed_time * 1000),
          distance: act.distance,
          duration: act.elapsed_time,
          totalElevationGain: act.total_elevation_gain,
          averageSpeed: act.average_speed,
          calories: act.calories,
          name: act.name,
          averageHeartRate: act.average_heartrate,
          stravaID: act.id,
          dataSource: Sources.STRAVA,
          lastUpdate: new Date(),
          route: act.map?.summary_polyline || null, // Save route polyline if available
          user: req.user.sub, // Associate with logged in user ID from JWT
          
        };
  
        try {
          const savedActivity = await Activity.create(activity);

          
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

// Helper function to map Strava activity types to our ActivityTypes enum
function mapStravaType(stravaType) {
  const typeMap = {
    'Run': ActivityTypes.RUNNING,
    'Ride': ActivityTypes.CYCLING,
    'Swim': ActivityTypes.SWIMMING
  };
  return typeMap[stravaType] || ActivityTypes.RUNNING; // Default to RUNNING if type unknown
}
