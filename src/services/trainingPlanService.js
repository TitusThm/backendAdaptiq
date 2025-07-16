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
  const relevantSessions = trainingPlan.trainingSessions.filter((session) => {
    const sessionDate = new Date(session.scheduledDate);
    return sessionDate >= now;
  });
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

  console.log(
    "=== SERVICE: Fetching recent activities for user:",
    userId,
    "==="
  );
  // Fetch user's recent activities for AI context
  const activities =
    (await getRecentActivitiesForAI(userId)) || "No recent activities found";
  console.log("=== SERVICE: Recent activities retrieved ===");
  console.log("Activities data:", activities);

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

  // Log all parameters being sent to OpenAI
  console.log("=== OPENAI PROMPT DETAILS ===");
  console.log(
    "Prompt ID: pmpt_6865250f55bc8196841d2c4c14ab562a025a5e49e862b4f6"
  );
  console.log("Prompt Version: 15");
  console.log("=== PROMPT VARIABLES ===");
  Object.entries(promptVariables).forEach(([key, value]) => {
    console.log(`${key}:`, value);
  });
  console.log("=== END VARIABLES ===");

  const response = await openai.responses.create({
    prompt: {
      id: "pmpt_6865250f55bc8196841d2c4c14ab562a025a5e49e862b4f6",
      version: "15",
      variables: promptVariables,
    },
  });

  console.log("=== OPENAI RESPONSE RECEIVED ===");

  let planJson =
    response.output_text ||
    (response.output && response.output.text) ||
    response.text ||
    response;
  if (typeof planJson !== "string") planJson = JSON.stringify(planJson);
  const planData = JSON.parse(planJson);
  const populatedPlan = await importTrainingPlanForUser(userId, planData);

  console.log("=== TRAINING PLAN IMPORTED SUCCESSFULLY ===");

  return populatedPlan;
}

export async function importTrainingPlanForUser(userId, data) {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");
  const existingPlan = await TrainingPlan.findOne({ user: userId });
  if (existingPlan) {
    await TrainingSession.deleteMany({ trainingPlan: existingPlan._id });
    await Goal.findOneAndDelete({ trainingPlan: existingPlan._id });
    await TrainingPlan.findByIdAndDelete(existingPlan._id);
  }
  if (!data || !data.trainingPlan)
    throw new Error("Missing or invalid training plan data");
  const trainingPlan = await TrainingPlan.create({
    scheduledDate: new Date(data.trainingPlan.scheduledDate),
    description: data.trainingPlan.description,
    user: userId,
    streak: 0,
    completed: false,
    trainingSessions: [],
    goal: null,
  });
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
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, {
    trainingSessions: sessions.map((s) => s._id),
  });
  let goal = await Goal.findOne({ trainingPlan: trainingPlan._id });
  if (goal) {
    console.log("Goal update - Raw dates from AI:", {
      startDate: data.trainingPlan.goal.startDate,
      endDate: data.trainingPlan.goal.endDate,
    });
    goal = await Goal.findByIdAndUpdate(
      goal._id,
      {
        ...data.trainingPlan.goal,
        startDate: new Date(data.trainingPlan.goal.startDate),
        endDate: new Date(data.trainingPlan.goal.endDate),
      },
      { new: true }
    );
    console.log("Goal update - Parsed dates:", {
      startDate: goal.startDate,
      endDate: goal.endDate,
    });
  } else {
    console.log("Goal creation - Raw dates from AI:", {
      startDate: data.trainingPlan.goal.startDate,
      endDate: data.trainingPlan.goal.endDate,
    });
    goal = await Goal.create({
      ...data.trainingPlan.goal,
      startDate: new Date(data.trainingPlan.goal.startDate),
      endDate: new Date(data.trainingPlan.goal.endDate),
      trainingPlan: trainingPlan._id,
    });
    console.log("Goal creation - Parsed dates:", {
      startDate: goal.startDate,
      endDate: goal.endDate,
    });
  }
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { goal: goal._id });
  await User.findByIdAndUpdate(userId, { trainingPlan: trainingPlan._id });
  
  // Link existing answers to the newly created training plan
  // This handles the case where users completed the questionnaire before having a training plan
  await Answer.updateMany(
    { user: userId, trainingPlan: null },
    { trainingPlan: trainingPlan._id }
  );
  
  // Update the training plan's answers array with the linked answers
  const linkedAnswers = await Answer.find({ user: userId, trainingPlan: trainingPlan._id });
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { 
    answers: linkedAnswers.map(answer => answer._id) 
  });
  
  const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
    .populate("trainingSessions")
    .populate("goal")
    .populate("answers");
  return populatedPlan;
}

/**
 * Auto-matches completed activities with scheduled training sessions
 *
 * Matching criteria:
 * - Same date and activity type
 * - Session not completed and not linked to another activity
 * - Activity achieves ≥90% of planned distance AND duration
 * - First matching session wins
 *
 * @param {Object} activity - Created activity (distance in meters, duration in seconds)
 * @param {string} userId - User ID
 * @returns {Object|null} Match result with session/activity details, or null
 */
export async function matchActivityWithSession(activity, userId) {
  try {
    console.log(
      "Auto-match attempt:",
      activity.type,
      "on",
      activity.startTime.toISOString().split("T")[0]
    );

    // Get user's training plan with sessions
    const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate(
      "trainingSessions"
    );

    if (!trainingPlan || !trainingPlan.trainingSessions?.length) {
      console.log("No training plan or sessions found for user");
      return null;
    }

    // Normalize dates for comparison (ignore time)
    const activityDate = new Date(activity.startTime);
    activityDate.setHours(0, 0, 0, 0);

    // Find candidate sessions: same date, same type, not completed, not linked
    const candidateSessions = trainingPlan.trainingSessions.filter(
      (session) => {
        const sessionDate = new Date(session.scheduledDate);
        sessionDate.setHours(0, 0, 0, 0);

        return (
          sessionDate.getTime() === activityDate.getTime() &&
          session.type === activity.type &&
          !session.completed &&
          !session.activity
        );
      }
    );

    if (!candidateSessions.length) {
      return null;
    }

    // Check performance criteria for each candidate (first match wins)
    for (const session of candidateSessions) {
      const matchResult = checkSessionMatch(activity, session);

      if (matchResult.matches) {
        console.log("Auto-match success:", session.title, `(${session.type})`);

        // Update database: mark session completed and link bidirectionally
        await TrainingSession.findByIdAndUpdate(session._id, {
          completed: true,
          activity: activity._id,
        });

        await activity.constructor.findByIdAndUpdate(activity._id, {
          trainingSession: session._id,
        });

        return {
          matched: true,
          session: {
            id: session._id,
            title: session.title,
            type: session.type,
            scheduledDate: session.scheduledDate,
          },
          activity: {
            id: activity._id,
            name: activity.name,
            type: activity.type,
            dataSource: activity.dataSource,
          },
          matchDetails: matchResult,
        };
      }
    }

    console.log("No sessions met the matching criteria");
    return null;
  } catch (error) {
    console.error("Error in matchActivityWithSession:", error);
    return null; // Fail gracefully
  }
}

/**
 * Checks if activity meets session performance criteria (≥90% of planned distance AND duration)
 *
 * @param {Object} activity - Activity (distance in meters, duration in seconds)
 * @param {Object} session - Session (distance in km, duration in minutes)
 * @returns {Object} Match result with boolean flags and percentages
 */
function checkSessionMatch(activity, session) {
  const tolerance = 0.1; // 10% tolerance (90% minimum required)

  // Convert units: activity (meters, seconds) → session (km, minutes)
  const activityDurationMinutes = activity.duration / 60;
  const activityDistanceKm = activity.distance / 1000;

  // Calculate 90% thresholds
  const minRequiredDistance = session.distance * (1 - tolerance);
  const minRequiredDuration = session.duration * (1 - tolerance);

  // Check criteria
  const distanceMatch = activityDistanceKm >= minRequiredDistance;
  const durationMatch = activityDurationMinutes >= minRequiredDuration;

  // Log failures for debugging
  if (!distanceMatch || !durationMatch) {
    console.log(
      "Match criteria not met:",
      !distanceMatch
        ? `distance ${activityDistanceKm}km < ${minRequiredDistance}km`
        : "",
      !durationMatch
        ? `duration ${activityDurationMinutes}min < ${minRequiredDuration}min`
        : ""
    );
  }

  return {
    matches: distanceMatch && durationMatch,
    distanceMatch,
    durationMatch,
    distancePercentage: (activityDistanceKm / session.distance) * 100,
    durationPercentage: (activityDurationMinutes / session.duration) * 100,
  };
}
