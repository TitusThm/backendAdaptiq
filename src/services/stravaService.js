import Activity, { Sources } from "../models/Activity.js";
import Notification from "../models/Notification.js";
import { matchActivityWithSession } from '../services/trainingPlanService.js';
import { ActivityTypes } from '../models/TrainingSession.js';

export async function saveStravaActivity(act, userId) {
        // check if activity already exists in database
        // const existing = await Activity.findOne({ stravaID: act.id, user: userId})
        const existing = await checkActivityExists(act.id, userId)
        if (existing) {
            // if the activity already exists do not write anything into the database and return
            return;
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
          user: userId, // Associate with logged in user ID from JWT
          
        };

        try {
            const savedActivity = await Activity.create(activity);
            return savedActivity;
          } catch (err) {
            console.error('Error saving activity:', err.message);
          }
    }

// Helper function to map Strava activity types to our ActivityTypes enum
function mapStravaType(stravaType) {
    const typeMap = {
      'Run': ActivityTypes.RUNNING,
      'Ride': ActivityTypes.CYCLING,
      'Swim': ActivityTypes.SWIMMING
    };
    return typeMap[stravaType] || ActivityTypes.RUNNING; // Default to RUNNING if type unknown
  }

export async function checkActivityExists(stravaID, userId) {
  return await Activity.findOne({ stravaID, user: userId });
}
