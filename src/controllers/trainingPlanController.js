import OpenAI from "openai";
import dotenv from "dotenv";
import * as trainingPlanService from "../services/trainingPlanService.js";
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const getTrainingPlans = async (req, res) => {
  try {
    const userId = req.user.sub;

    if (!userId) {
      console.error("No user ID found in token");
      return res.status(401).json({ error: "User not authenticated" });
    }

    // Get the training plan for the user
    const trainingPlan = await trainingPlanService.getTrainingPlansForUser(
      userId
    );

    //No training plan found, return an empty array
    if (!trainingPlan) {
      console.log("No training plan found, creating default plan");
      return res.json([]);
    }

    res.json([trainingPlan]);
  } catch (error) {
    console.error("Error in getTrainingPlans:", error);
    res
      .status(500)
      .json({ error: "Failed to fetch training plan", details: error.message });
  }
};

export const exportTrainingPlanICS = async (req, res) => {
  try {
    const userId = req.user.sub;
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    //Call the training plan service to export the training plan as an ICS file
    const icsData = await trainingPlanService.exportTrainingPlanICSForUser(userId);

    //Set the headers for the response
    res.setHeader("Content-Type", "text/calendar");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="training-schedule.ics"'
    );
    res.send(icsData);
  } catch (error) {
    console.error("Error exporting training plan as ICS:", error);
    
    // Handle specific service layer errors
    if (error.message === "No training plan found") {
      return res.status(404).json({ error: error.message });
    }
    
    res.status(500).json({
      error: "Failed to export training plan as ICS",
      details: error.message,
    });
  }
};

// Get the next scheduled training session for the current user
export const getNextTrainingSession = async (req, res) => {
  try {
    const userId = req.user.sub;
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }
    
    //Call the training plan service to get the next training session for the user
    const nextSession = await trainingPlanService.getNextTrainingSessionForUser(userId);
    res.json(nextSession);
  } catch (error) {
    console.error("Error fetching next training session:", error);
    
    // Handle specific service layer errors
    if (error.message === "No training sessions found" || 
        error.message === "No upcoming training session found") {
      return res.status(404).json({ error: error.message });
    }
    
    res.status(500).json({
      error: "Failed to fetch next training session",
      details: error.message,
    });
  }
};

export const updateTrainingPlan = async (req, res) => {
  try {
    const userId = req.user.sub;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }
    const updates = req.body;

    //Call the training plan service to update the training plan for the user
    const updatedPlan = await trainingPlanService.updateTrainingPlan(userId, updates);
    res.json({ success: true, trainingPlan: updatedPlan });
  } catch (error) {
    console.error('Error updating training plan:', error);
    res.status(500).json({ error: error.message || 'Failed to update training plan' });
  }
};

export const generateTrainingPlan = async (req, res) => {
  try {
    const {
      fitnessstatus,
      workoutfrequency,
      specialevent,
      eventdate,
      sportstoimprove,
      healthissues,
      targettime,
      today,
    } = req.body;

    const userId = req.user.sub;

    console.log("Controller: Generating training plan");

    // Service: Generate training plan
    const populatedPlan = await trainingPlanService.generateTrainingPlanWithAI(
      req.body,
      userId
    );

    console.log("Controller: Training plan generated successfully");

    res.json({
      success: true,
      message: "Training plan generated and imported successfully",
      trainingPlan: populatedPlan,
    });
  } catch (error) {
    console.error("Controller: Error generating training plan");
    console.error("Error:", error);
    res.status(500).json({ error: error.message });
  }
};
