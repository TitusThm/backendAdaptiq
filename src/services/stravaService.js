import Activity, { Sources } from "../models/Activity.js";
import Notification from "../models/Notification.js";
import { ActivityTypes } from "../models/TrainingSession.js";
import axios from "axios";
import AuthProvider from "../models/AuthProvider.js";
import stravaConfig from "../config/strava.js";
import { matchActivityWithSession } from "./activityMatchingService.js";
import User from "../models/User.js";

export async function saveStravaActivity(act, userId) {
  // check if activity already exists in database
  // const existing = await Activity.findOne({ stravaID: act.id, user: userId})
  const existing = await checkActivityExists(act.id, userId);
  if (existing) {
    // if the activity already exists do not write anything into the database and return
    return;
  }

  const activity = {
    type: mapStravaType(act.type),
    startTime: new Date(act.start_date),
    endTime: new Date(act.start_date_local).getTime() + act.elapsed_time * 1000,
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
    console.error("Error saving activity:", err.message);
  }
}

// Helper function to map Strava activity types to our ActivityTypes enum
function mapStravaType(stravaType) {
  const typeMap = {
    Run: ActivityTypes.RUNNING,
    Ride: ActivityTypes.CYCLING,
    Swim: ActivityTypes.SWIMMING,
  };
  return typeMap[stravaType] || ActivityTypes.RUNNING; // Default to RUNNING if type unknown
}

export async function checkActivityExists(stravaID, userId) {
  return await Activity.findOne({ stravaID, user: userId });
}

export async function importStravaActivityFromWebhook(athleteId, activityId) {
  // Find the AuthProvider for this athlete
  const authProvider = await AuthProvider.findOne({
    provider_id: athleteId,
    provider: "STRAVA",
  });
  if (!authProvider) {
    console.log("No auth provider found");
    return;
  }

  let accessToken = authProvider.accessToken;
  const accessTokenExpired = authProvider.expiresAt < new Date();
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
        console.error(
          "Failed to fetch new access token from Strava:",
          actError.message
        );
        return;
      }

      const { access_token, refresh_token, expires_at } = response.data;
      accessToken = access_token;

      await AuthProvider.findOneAndUpdate(
        { provider_id: athleteId, provider: "STRAVA" },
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
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });
  } catch (actError) {
    // Log the error message
    console.error("Failed to fetch activity from Strava:", actError.message);
    return;
  }

  // Check if activity already exists for this user
  const existing = await checkActivityExists(
    activity.data.id,
    authProvider.user
  );
  if (existing) {
    return;
  }

  // Save the activity using the same logic as saveStravaActivity
  const newActivity = {
    type: mapStravaType(activity.data.type),
    startTime: new Date(activity.data.start_date),
    endTime:
      new Date(activity.data.start_date_local).getTime() +
      activity.data.elapsed_time * 1000,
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
    console.error("Error saving activity:", err.message);
  }
}

export async function exchangeStravaCodeAndImportActivities(userId, code) {
  // 1. Exchange the code for Strava access and refresh tokens
  let response;
  try {
    response = await axios.post(stravaConfig.authUrl, {
      client_id: stravaConfig.clientId,
      client_secret: stravaConfig.clientSecret,
      code,
      grant_type: "authorization_code",
    });
  } catch (err) {
    throw new Error("Failed to exchange code for tokens: " + err.message);
  }

  const { access_token, refresh_token, expires_at, athlete } = response.data;

  // 2. Update or create the AuthProvider
  const authProvider = await AuthProvider.findOneAndUpdate(
    { user: userId, provider: "STRAVA" },
    {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresAt: expires_at ? new Date(expires_at * 1000) : undefined,
      provider_id: athlete?.id,
    },
    { upsert: true, new: true }
  );

  // 3. add authprovider id to user
  const user = await User.findById(userId);
  user.authProviders.push(authProvider._id);
  await user.save();

  // 4. Fetch the user's activities from Strava
  let activities;
  try {
    activities = await axios.get(stravaConfig.activitiesUrl, {
      headers: {
        Authorization: `Bearer ${access_token}`,
        "Content-Type": "application/json",
      },
    });
  } catch (actError) {
    throw new Error(
      "Failed to fetch activities from Strava: " + actError.message
    );
  }

  if (!activities || !activities.data) {
    throw new Error("No activities data received from Strava");
  }

  // 5. Save each activity and try to match with sessions
  const matchedSessions = [];
  for (const act of activities.data) {
    if (["Run", "Ride", "Swim"].includes(act.type)) {
      try {
        const savedActivity = await saveStravaActivity(act, userId);
        if (savedActivity) {
          // Auto-match Strava activities with training sessions
          try {
            const matchResult = await matchActivityWithSession(
              savedActivity,
              userId
            );
            if (matchResult?.matched) {
              await Notification.createAutoMatchNotification(
                userId,
                matchResult
              );
              matchedSessions.push(matchResult);
            }
          } catch (matchError) {
            console.error(
              "Error during automatic session matching for Strava activity:",
              matchError
            );
          }
        }
      } catch (err) {
        console.error("Error saving activity:", err.message);
      }
    }
  }

  return {
    success: true,
    message: "Strava activities imported",
    matchedSessions: matchedSessions.length > 0 ? matchedSessions : undefined,
  };
}

// disconnect strava in database
export async function disconnectStrava(userId) {
  try {
    // delete strava from auth providres list of user
    await AuthProvider.deleteMany({ user: userId, provider: "STRAVA" });
    return {
      success: true,
      message: "Strava disconnected",
    };
  } catch (err) {
    console.error("Error disconnecting Strava:", err.message);
    throw new Error("Failed to disconnect Strava");
  }
}
