# Backend Service

## Project Structure
```
src/
├── config/             # Configuration files
│   └── database.js     # Database connection configuration
├── controllers/        # Route controllers
│   └── index.js       # Controller exports
├── middleware/         # Custom middleware
│   └── index.js       # Middleware exports
├── models/            # Database models
│   └── index.js       # Model exports
├── routes/            # API routes
│   └── index.js       # Route definitions
├── services/          # Business logic
│   └── index.js       # Service exports
├── utils/             # Utility functions
│   └── index.js       # Utility exports
├── app.js            # Express app setup
└── server.js         # Server entry point
```

## Separation of Concerns: Services and Routes

- **services/**: Contains business logic and data access functions. These are plain JavaScript functions (no Express code).
- **routes/**: Contains Express routers. These files define HTTP endpoints and call the appropriate service functions.
- **app.js**: Sets up the Express app and mounts the routers.

### Example Usage

**services/userService.js**
```js
// src/services/userService.js
const User = require('../models/userModel');

async function getAllUsers() {
  return await User.find();
}

async function getUserById(id) {
  return await User.findById(id);
}

module.exports = { getAllUsers, getUserById };
```

**routes/userRoutes.js**
```js
// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userService = require('../services/userService');

router.get('/', async (req, res) => {
  const users = await userService.getAllUsers();
  res.json(users);
});

router.get('/:id', async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  if (user) res.json(user);
  else res.status(404).json({ message: 'User not found' });
});

module.exports = router;
```

**app.js**
```js
const userRoutes = require('./routes/userRoutes');
app.use('/api/users', userRoutes);
```

---

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file based on `.env.example`

3. Start the application:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## Docker Setup
Start the application with Docker Compose:
```bash
docker-compose up -d
docker-compose stop
```

## API Documentation
API documentation will be available at `/api-docs` when the server is running. 

## Stripe CLI Setup
To test and develop Stripe webhooks locally, the Stripe CLI is required.
To run Stripe-related features (e.g. webhooks, test payments), you must be added to the Stripe project we're using.
Please ask Jul R. to invite you to the Stripe dashboard.
Once you're added, you can log in via the CLI and access the shared test data.

1. Install Stripe
    To test and develop Stripe webhooks locally, you'll need the [Stripe CLI](https://docs.stripe.com/stripe-cli?locale=de-DE&install-method=homebrew).
    Follow the installation instructions for your platform (macOS, Windows, Linux) in the official documentation.

2. Login
    Once installed, login to your stripe account. 
    ```bash
    stripe login

3. Forward Webhooks to Local Server
    To forward events to the local webhook endpoint.
    stripe listen --forward-to localhost:3000/api/webhook

4. Set Webhook Secret
    The CLI will print a whsec_... secret. Add it to your .env file:
    STRIPE_WEBHOOK_SECRET=whsec_...


## Strava Webhook 

Strava permits only one active push subscription per application. Because a free ngrok http 3000 tunnel gives a new random URL each time, you must recreate (or delete + recreate) the subscription whenever the tunnel URL changes unless you use a fixed domain.

1. Start ngrok: run ngrok http 3000 and copy the HTTPS forwarding URL (e.g. https://e132a8dcf484.ngrok.io).

2. Check existing subscription:
GET https://www.strava.com/api/v3/push_subscriptions?client_id=121356&client_secret=42e94d1d42ae2715ecdc26372024e121096d3f0b

If the returned JSON array is not empty, note the "id".



3. (If needed) delete existing subscription:
Schema:
Current [Webhook_id] = 293578
DELETE https://www.strava.com/api/v3/push_subscriptions/[Webhook_id]?client_id=121356&client_secret=42e94d1d42ae2715ecdc26372024e121096d3f0b


4. Create new subscription. Let CALLBACK_URL = <ngrok_url>/strava/webhook.

Your ngrok url: [ngrok_url]

POST https://www.strava.com/api/v3/push_subscriptions?client_id=121356&client_secret=42e94d1d42ae2715ecdc26372024e121096d3f0b&callback_url=[ngrok_url]/strava/webhook&verify_token=098242903874ahdw832