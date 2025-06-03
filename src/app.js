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

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// Load Swagger document
const swaggerDocument = YAML.load(join(__dirname, "../docs/swagger.yaml"));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Debug middleware to log all incoming requests
app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.url}`);
  next();
});

// Swagger UI setup
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Routes
app.use("/auth", authRoutes);
app.use("/strava", stravaRoutes);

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
    console.log('\nRegistered Routes:');
    app._router.stack.forEach((middleware) => {
      if (middleware.route) { // routes registered directly on the app
        console.log(`${Object.keys(middleware.route.methods).toUpperCase()} ${middleware.route.path}`);
      } else if (middleware.name === 'router') { // router middleware
        console.log(`\nRouter: ${middleware.regexp}`);
        middleware.handle.stack.forEach((handler) => {
          if (handler.route) {
            console.log(`  ${Object.keys(handler.route.methods).toUpperCase()} ${handler.route.path}`);
          }
        });
      }
    });
  })
  .catch((err) => console.error("MongoDB connection error:", err));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

export default app;
