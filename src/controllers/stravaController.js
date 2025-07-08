import axios from 'axios';
import stravaConfig from '../config/strava.js';
import Activity, { Sources } from '../models/Activity.js';
import { ActivityTypes } from '../models/TrainingSession.js';

export const exchangeToken = async (req, res) => {
  try {
    const { code } = req.body;

    console.log("code", code);
    console.log("current request user", req.user);

    const response = await axios.post(stravaConfig.authUrl, {
      client_id: stravaConfig.clientId,
      client_secret: stravaConfig.clientSecret,
      code,
      grant_type: 'authorization_code'
    });

    const { access_token, refresh_token } = response.data;
    console.log("REACHED AFTER TOKEN LOG"); 
    console.log('Strava tokens received:', { access_token, refresh_token });
    console.log("REACHED AFTER TOKEN LOG 22222"); // is this printed?

    // Optionally save tokens to DB

    console.log('Attempting to fetch activities...');
    console.log('Using URL:', stravaConfig.activitiesUrl);
    
    let activities;
    try {
      activities = await axios.get(stravaConfig.activitiesUrl, {
        headers: { 
          'Authorization': `Bearer ${access_token}`,
          'Content-Type': 'application/json'
        }
      });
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

    if (!activities || !activities.data) {
      console.error('No activities data in response');
      console.error('Full response:', activities);
      return res.status(500).json({ error: 'No activities data received from Strava' });
    }

    console.log("TEST RESPONSE");
    console.log("Number of activities received:", activities.data.length);
    console.log("First activity (if any):", activities.data[0]);

    // Save activities to DB with proper schema mapping
    for (const act of activities.data) {
      console.log(`Processing activity: ${act.name} (${act.type})`);
      console.log(`  Route data available: ${act.map?.summary_polyline ? 'YES' : 'NO'}`);
      if (act.map?.summary_polyline) {
        console.log(`  Polyline length: ${act.map.summary_polyline.length} characters`);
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
        route: act.map?.summary_polyline || null,
        user: req.user.sub,
        
      };

      try {
        const savedActivity = await Activity.create(activity);
        console.log(`Saved activity: ${act.name}`);
        console.log(`  Route saved: ${savedActivity.route ? 'YES' : 'NO'}`);
      } catch (err) {
        console.error('Error saving activity:', err.message);
      }
    }

    res.json({ success: true, message: "Strava activities imported" });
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
