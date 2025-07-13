// config/strava.js

// Strava API configuration object
const config = {
  // Your Strava application client ID (from environment variables)
  clientId: process.env.STRAVA_CLIENT_ID,

  // Your Strava application client secret (from environment variables)
  clientSecret: process.env.STRAVA_CLIENT_SECRET,

  // The redirect URI registered with Strava (where Strava will send the user after authentication)
  // This should match the value set in your Strava app settings
  redirectUri: process.env.VITE_BACKEND_BASE_URL,

  // Strava endpoint to exchange authorization code for access token
  authUrl: 'https://www.strava.com/oauth/token',

  // Strava endpoint to fetch the authenticated user's activities
  activitiesUrl: 'https://www.strava.com/api/v3/athlete/activities',
  singleActivitiesUrl: 'https://www.strava.com/api/v3/activities',
};

export default config;