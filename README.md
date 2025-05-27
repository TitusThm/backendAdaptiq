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