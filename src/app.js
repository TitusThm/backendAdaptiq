// Set timezone to UTC globally for the entire application
process.env.TZ = 'UTC';

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import passport from "passport";
import stravaRoutes from "./routes/strava.js";
import { verifyToken } from "./middleware/verifyToken.js";
import answerRoutes from "./routes/answer.js";
import userRoutes from "./routes/user.js";
import chatRoutes from "./routes/chatRoutes.js";
import trainingPlanRoutes from "./routes/trainingPlanRoutes.js";
import activityRoutes from "./routes/activity.js";
import paymentRoutes from "./routes/payment.js";
import stripeWebhookRoutes from "./routes/stripeWebhook.js";
import { Storage } from "@google-cloud/storage";
import trainingSessionRoutes from "./routes/trainingSessionRoutes.js";
import notificationRoutes from "./routes/notifications.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// Load Swagger document
const swaggerDocument = YAML.load(join(__dirname, "../docs/swagger.yaml"));

// CORS configuration - apply before other middleware
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    optionsSuccessStatus: 204,
  })
);

// Important: Stripe webhook route must be before express.json middleware
app.use("/api/webhook", stripeWebhookRoutes);

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Add headers middleware for additional CORS support
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", req.headers.origin);
  res.header("Access-Control-Allow-Credentials", true);
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  // Handle preflight requests
  if (req.method === "OPTIONS") {
    return res.status(204).send();
  }

  // Debug middleware to log all incoming requests
  //app.use((req, res, next) => {
  //console.log(`Incoming request: ${req.method} ${req.url}`);

  next();
});

// Swagger UI setup
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Health check route
app.get("/", (req, res) => {
  res.json({ message: "Server is running" });
});

// Auth routes
app.use("/auth", authRoutes);

// Strava routes
app.use("/strava", stravaRoutes);

// Answer routes
app.use("/api", answerRoutes);

// Chat routes
app.use("/api/chat", chatRoutes);

// Training plan routes
app.use("/api/training-plans", trainingPlanRoutes);

// Training session routes
app.use("/api/training-sessions", trainingSessionRoutes);

// Activity routes
app.use("/api/activities", activityRoutes);

// Notification routes
app.use("/api/notifications", notificationRoutes);

// Payment routes
app.use("/api/payment", paymentRoutes);

// Protected route
app.get("/protected", verifyToken, (req, res) => {
  res.json({ message: "This is a protected route", user: req.user });
});

// User routes
app.use("/user", userRoutes);

// Database connection
/* mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));
 */
// Basic route for testing
app.get("/", (req, res) => {
  res.json({ message: "Server is running" });
});

// Database connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    // Print routes after everything is set up
    console.log("\nRegistered Routes:");
    app._router.stack.forEach((middleware) => {
      if (middleware.route) {
        // routes registered directly on the app
        console.log(
          `${Object.keys(middleware.route.methods).toUpperCase()} ${
            middleware.route.path
          }`
        );
      } else if (middleware.name === "router") {
        // router middleware
        console.log(`\nRouter: ${middleware.regexp}`);
        middleware.handle.stack.forEach((handler) => {
          if (handler.route) {
            console.log(
              `  ${Object.keys(handler.route.methods).toUpperCase()} ${
                handler.route.path
              }`
            );
          }
        });
      }
    });
  })
  .catch((err) => console.error("MongoDB connection error:", err));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err?.stack || err || "Unknown error");
  res.status(500).json({ message: "Something went wrong!" });
});

export default app;
