// config/strava.js
const config = {
  clientId: process.env.STRAVA_CLIENT_ID_DATA,
  clientSecret: process.env.STRAVA_CLIENT_SECRET_DATA,
  redirectUri: process.env.STRAVA_REDIRECT_URI_DATA,
  authUrl: 'https://www.strava.com/oauth/token',
  activitiesUrl: 'https://www.strava.com/api/v3/athlete/activities',
};

export default config;