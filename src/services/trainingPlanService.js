import TrainingPlan from "../models/TrainingPlan.js";
import TrainingSession from "../models/TrainingSession.js";
import User from "../models/User.js";
import Goal from "../models/Goal.js";
import Answer from "../models/Answer.js";
import { getRecentActivitiesForAI } from "./activityService.js";
import ical from "ical-generator";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function getTrainingPlansForUser(userId) {
  return await TrainingPlan.findOne({ user: userId })
    .populate({
      path: "trainingSessions",
      options: { sort: { scheduledDate: 1 } },
    })
    .populate("goal")
    .populate("answers");
}

export async function exportTrainingPlanICSForUser(userId) {
  const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate({
    path: "trainingSessions",
    options: { sort: { scheduledDate: 1 } },
  });
  if (!trainingPlan) throw new Error("No training plan found");
  const now = new Date();

  //Filter the training sessions to only include the ones that are relevant to the user
  const relevantSessions = trainingPlan.trainingSessions.filter((session) => {
    const sessionDate = new Date(session.scheduledDate);
    return sessionDate >= now;
  });

  //Create a new calendar
  const calendar = ical({ name: "My Training Plan" });
  relevantSessions.forEach((session) => {
    const start = new Date(session.scheduledDate);
    const durationMinutes = session.duration || 60;
    const end = new Date(start.getTime() + durationMinutes * 60000);
    if (!isNaN(start) && !isNaN(end)) {
      calendar.createEvent({
        start,
        end,
        summary: session.type || "Training Session",
        description: session.description || "",
        location: "",
      });
    }
  });
  return calendar.toString();
}

export async function getNextTrainingSessionForUser(userId) {
  const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate({
    path: "trainingSessions",
    options: { sort: { scheduledDate: 1 } },
  });
  if (
    !trainingPlan ||
    !trainingPlan.trainingSessions ||
    trainingPlan.trainingSessions.length === 0
  ) {
    throw new Error("No training sessions found");
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nextSession = trainingPlan.trainingSessions.find((session) => {
    const sessionDate = new Date(session.scheduledDate);
    return sessionDate >= today && !session.completed;
  });
  if (!nextSession) throw new Error("No upcoming training session found");
  return nextSession;
}

export async function generateTrainingPlanWithAI(body, userId) {
  const {
    fitnessstatus,
    workoutfrequency,
    specialevent,
    eventdate,
    sportstoimprove,
    healthissues,
    targettime,
    today,
  } = body;

  // Fetch user's recent activities for AI context
  const activities =
    (await getRecentActivitiesForAI(userId)) || "No recent activities found";


  // Prepare all variables for the prompt
  const promptVariables = {
    fitnessstatus,
    workoutfrequency,
    specialevent,
    eventdate: eventdate || "none",
    sportstoimprove: Array.isArray(sportstoimprove) 
      ? sportstoimprove.join(", ") 
      : sportstoimprove || "none",
    healthissues,
    targettime: targettime || "none",
    today,
    activities,
  };

  //Call the OpenAI API to generate a training plan
  const response = await openai.responses.create({
    prompt: {
      id: "pmpt_6865250f55bc8196841d2c4c14ab562a025a5e49e862b4f6",
      version: "18",
      variables: promptVariables,
    },
  });

  console.log("OpenAI response received");

  //Parse the response from the OpenAI API
  let planJson =
    response.output_text ||
    (response.output && response.output.text) ||
    response.text ||
    response;
  if (typeof planJson !== "string") planJson = JSON.stringify(planJson);
  const planData = JSON.parse(planJson);

  //Import the training plan for the user
  const populatedPlan = await importTrainingPlanForUser(userId, planData);

  console.log("Training plan imported successfully");

  return populatedPlan;
}

export async function importTrainingPlanForUser(userId, data) {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  //Check if the user has an existing training plan
  const existingPlan = await TrainingPlan.findOne({ user: userId });

  // Delete existing training plan if it exists
  if (existingPlan) {
    await TrainingSession.deleteMany({ trainingPlan: existingPlan._id });
    await Goal.findOneAndDelete({ trainingPlan: existingPlan._id });
    await TrainingPlan.findByIdAndDelete(existingPlan._id);
  }

  //Check if the training plan data is valid
  if (!data || !data.trainingPlan)
    throw new Error("Missing or invalid training plan data");

  // Create new training plan
  const trainingPlan = await TrainingPlan.create({
    scheduledDate: new Date(data.trainingPlan.scheduledDate),
    description: data.trainingPlan.description,
    user: userId,
    streak: 0,
    completed: false,
    trainingSessions: [],
    goal: null,
  });

  // Create new training sessions
  const sessions = await Promise.all(
    data.trainingPlan.trainingSessions.map(async (session) => {
      const newSession = await TrainingSession.create({
        ...session,
        title: session.title || `Imported Session`,
        scheduledDate: new Date(session.scheduledDate),
        trainingPlan: trainingPlan._id,
      });
      return newSession;
    })
  );

  // Update training plan with new sessions
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, {
    trainingSessions: sessions.map((s) => s._id),
  });

  // Create new goal
  let goal = await Goal.findOne({ trainingPlan: trainingPlan._id });

  // Update goal if it exists
  if (goal) {
    goal = await Goal.findByIdAndUpdate(
      goal._id,
      {
        ...data.trainingPlan.goal,
        startDate: new Date(data.trainingPlan.goal.startDate),
        endDate: new Date(data.trainingPlan.goal.endDate),
      },
      { new: true }
    );
  } else {
    goal = await Goal.create({
      ...data.trainingPlan.goal,
      startDate: new Date(data.trainingPlan.goal.startDate),
      endDate: new Date(data.trainingPlan.goal.endDate),
      trainingPlan: trainingPlan._id,
    });
  }

  // Update training plan with new goal
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { goal: goal._id });

  // Update user with new training plan
  await User.findByIdAndUpdate(userId, { trainingPlan: trainingPlan._id });

  // Link existing answers to the newly created training plan
  await Answer.updateMany(
    { user: userId, trainingPlan: null },
    { trainingPlan: trainingPlan._id }
  );
  
  // Update the training plan's answers array with the linked answers
  const linkedAnswers = await Answer.find({ user: userId, trainingPlan: trainingPlan._id });
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { 
    answers: linkedAnswers.map(answer => answer._id) 
  });
  
  //Populate the training plan with the new sessions, goal, and answers
  const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
    .populate("trainingSessions")
    .populate("goal")
    .populate("answers");
  return populatedPlan;
}

/**
 * Update a training session and handle training plan completion logic
 * @param {string} sessionId - The ID of the training session to update
 * @param {object} update - The update data for the session
 * @param {string} userId - The ID of the authenticated user
 * @returns {object} The updated session with potential trainingPlanCompleted flag
 */
export async function updateTrainingPlan(userId, updates) {
  // Only allow updating certain fields
  const allowedFields = ['description', 'streak', 'completed', 'goal', 'updatedAtDate'];
  const updateData = {};
  for (const key of allowedFields) {
    if (key in updates) {
      updateData[key] = updates[key];
    }
  }
  const updatedPlan = await TrainingPlan.findOneAndUpdate(
    { user: userId },
    updateData,
    { new: true }
  )
    .populate({ path: 'trainingSessions', options: { sort: { scheduledDate: 1 } } })
    .populate('goal')
    .populate('answers');
  if (!updatedPlan) throw new Error('Training plan not found');
  return updatedPlan;

}

export async function updateTrainingSession(sessionId, update, userId) {
  const session = await TrainingSession.findByIdAndUpdate(sessionId, update, { new: true });
  
  if (!session) {
    throw new Error("Training session not found");
  }

  // Check if this session belongs to the authenticated user
  const trainingPlan = await TrainingPlan.findById(session.trainingPlan).populate('trainingSessions');
  if (!trainingPlan || trainingPlan.user.toString() !== userId) {
    throw new Error('Unauthorized to update this session');
  }

  // If session was marked as completed, check if this is the last session in the plan
  if (update.completed === true && !trainingPlan.completed) {
    // Find the session with the latest scheduled date (the last session)
    const lastSession = trainingPlan.trainingSessions.reduce((latest, current) => {
      return new Date(current.scheduledDate) > new Date(latest.scheduledDate) ? current : latest;
    });

    // If the session being completed is the last session, mark the training plan as completed
    if (lastSession._id.toString() === sessionId) {
      await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { completed: true });
      console.log(`Training plan ${trainingPlan._id} marked as completed for user ${userId} - last session completed`);
      
      // Return additional flag to indicate plan completion
      return {
        ...session.toObject(),
        trainingPlanCompleted: true
      };
    }
  }

  return session;
}


