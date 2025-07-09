import TrainingPlan from '../models/TrainingPlan.js';
import TrainingSession from '../models/TrainingSession.js';
import User from '../models/User.js';
import Goal from '../models/Goal.js';
import OpenAI from "openai";
import ical from 'ical-generator';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function getTrainingPlansForUser(userId) {
  return await TrainingPlan.findOne({ user: userId })
    .populate({
      path: 'trainingSessions',
      options: { sort: { scheduledDate: 1 } }
    })
    .populate('goal')
    .populate('answers');
}

export async function exportTrainingPlanICSForUser(userId) {
  const trainingPlan = await TrainingPlan.findOne({ user: userId })
    .populate({
      path: 'trainingSessions',
      options: { sort: { scheduledDate: 1 } }
    });
  if (!trainingPlan) throw new Error('No training plan found');
  const now = new Date();
  const relevantSessions = trainingPlan.trainingSessions.filter(session => {
    const sessionDate = new Date(session.scheduledDate);
    return sessionDate >= now;
  });
  const calendar = ical({ name: 'My Training Plan' });
  relevantSessions.forEach(session => {
    const start = new Date(session.scheduledDate);
    const durationMinutes = session.duration || 60;
    const end = new Date(start.getTime() + durationMinutes * 60000);
    if (!isNaN(start) && !isNaN(end)) {
      calendar.createEvent({
        start,
        end,
        summary: session.type || 'Training Session',
        description: session.description || '',
        location: '',
      });
    }
  });
  return calendar.toString();
}

export async function getNextTrainingSessionForUser(userId) {
  const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate({
    path: 'trainingSessions',
    options: { sort: { scheduledDate: 1 } }
  });
  if (!trainingPlan || !trainingPlan.trainingSessions || trainingPlan.trainingSessions.length === 0) {
    throw new Error('No training sessions found');
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nextSession = trainingPlan.trainingSessions.find(session => {
    const sessionDate = new Date(session.scheduledDate);
    return ((sessionDate >= today) && !session.completed);
  });
  if (!nextSession) throw new Error('No upcoming training session found');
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
    today
  } = body;
  const response = await openai.responses.create({
    prompt: {
      id: "pmpt_6865250f55bc8196841d2c4c14ab562a025a5e49e862b4f6",
      version: "13",
      variables: {
        fitnessstatus,
        workoutfrequency,
        specialevent,
        eventdate,
        //sportstoimprove,
        healthissues,
        targettime,
        today
      }
    }
  });
  let planJson = response.output_text || (response.output && response.output.text) || response.text || response;
  if (typeof planJson !== 'string') planJson = JSON.stringify(planJson);
  const planData = JSON.parse(planJson);
  const populatedPlan = await importTrainingPlanForUser(userId, planData);
  return populatedPlan;
}

export async function importTrainingPlanForUser(userId, data) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');
  const existingPlan = await TrainingPlan.findOne({ user: userId });
  if (existingPlan) {
    await TrainingSession.deleteMany({ trainingPlan: existingPlan._id });
    await Goal.findOneAndDelete({ trainingPlan: existingPlan._id });
    await TrainingPlan.findByIdAndDelete(existingPlan._id);
  }
  if (!data || !data.trainingPlan) throw new Error('Missing or invalid training plan data');
  const trainingPlan = await TrainingPlan.create({
    scheduledDate: new Date(data.trainingPlan.scheduledDate),
    description: data.trainingPlan.description,
    user: userId,
    streak: 0,
    completed: false,
    trainingSessions: [],
    goal: null
  });
  const sessions = await Promise.all(
    data.trainingPlan.trainingSessions.map(async (session) => {
      const newSession = await TrainingSession.create({
        ...session,
        title: session.title || `Imported Session`,
        scheduledDate: new Date(session.scheduledDate),
        trainingPlan: trainingPlan._id
      });
      return newSession;
    })
  );
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, {
    trainingSessions: sessions.map(s => s._id)
  });
  let goal = await Goal.findOne({ trainingPlan: trainingPlan._id });
  if (goal) {
    goal = await Goal.findByIdAndUpdate(goal._id, {
      ...data.trainingPlan.goal,
      startDate: new Date(data.trainingPlan.goal.startDate),
      endDate: new Date(data.trainingPlan.goal.endDate)
    }, { new: true });
  } else {
    goal = await Goal.create({
      ...data.trainingPlan.goal,
      startDate: new Date(data.trainingPlan.goal.startDate),
      endDate: new Date(data.trainingPlan.goal.endDate),
      trainingPlan: trainingPlan._id
    });
  }
  await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { goal: goal._id });
  await User.findByIdAndUpdate(userId, { trainingPlan: trainingPlan._id });
  const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
    .populate('trainingSessions')
    .populate('goal')
    .populate('answers');
  return populatedPlan;
}

/**
 * Automatically match an activity with scheduled training sessions
 * Finds sessions on the same date with matching type and sufficient distance/duration
 * Marks matching sessions as completed and links them to the activity
 * 
 * @param {Object} activity - The activity that was just created
 * @param {string} userId - The user ID who owns the activity
 * @returns {Object|null} Information about matched session or null if no match
 */
export async function matchActivityWithSession(activity, userId) {
  try {
    console.log('Auto-match attempt:', activity.type, 'on', activity.startTime.toISOString().split('T')[0]);

    // Get user's training plan with sessions
    const trainingPlan = await TrainingPlan.findOne({ user: userId })
      .populate('trainingSessions');
    
    if (!trainingPlan || !trainingPlan.trainingSessions?.length) {
      console.log('No training plan or sessions found for user');
      return null;
    }

    // Convert activity start time to date for comparison
    const activityDate = new Date(activity.startTime);
    activityDate.setHours(0, 0, 0, 0);

    // Find sessions scheduled for the same date
    const candidateSessions = trainingPlan.trainingSessions.filter(session => {
      const sessionDate = new Date(session.scheduledDate);
      sessionDate.setHours(0, 0, 0, 0);
      
      const dateMatch = sessionDate.getTime() === activityDate.getTime();
      const typeMatch = session.type === activity.type;
      const notCompleted = !session.completed;
      const noActivity = !session.activity;
      
      return dateMatch && typeMatch && notCompleted && noActivity;
    });

    if (!candidateSessions.length) {
      return null;
    }

    // Check each candidate session for distance and duration match
    for (const session of candidateSessions) {
      const matchResult = checkSessionMatch(activity, session);
      
      if (matchResult.matches) {
        console.log('Auto-match success:', session.title, `(${session.type})`);

        // Mark session as completed and link to activity
        await TrainingSession.findByIdAndUpdate(session._id, {
          completed: true,
          activity: activity._id
        });

        // Update activity to reference the training session
        await activity.constructor.findByIdAndUpdate(activity._id, {
          trainingSession: session._id
        });

        return {
          matched: true,
          session: {
            id: session._id,
            title: session.title,
            type: session.type,
            scheduledDate: session.scheduledDate
          },
          activity: {
            id: activity._id,
            name: activity.name,
            type: activity.type,
            dataSource: activity.dataSource
          },
          matchDetails: matchResult
        };
      }
    }

    console.log('No sessions met the matching criteria');
    return null;

  } catch (error) {
    console.error('Error in matchActivityWithSession:', error);
    return null;
  }
}

/**
 * Check if an activity matches a training session's requirements
 * Activity must meet or exceed the planned distance and duration (with some tolerance)
 * 
 * @param {Object} activity - The completed activity
 * @param {Object} session - The planned training session
 * @returns {Object} Match result with details
 */
function checkSessionMatch(activity, session) {
  const tolerance = 0.10; // 10% tolerance (user specified -5% to -10%, we'll use -10%)
  
  // Convert activity duration from seconds to minutes for comparison
  const activityDurationMinutes = activity.duration / 60;
  
  // Convert activity distance from meters to kilometers for comparison
  const activityDistanceKm = activity.distance / 1000;
  
  // Calculate minimum required values (90% of planned)
  const minRequiredDistance = session.distance * (1 - tolerance);
  const minRequiredDuration = session.duration * (1 - tolerance);
  
  const distanceMatch = activityDistanceKm >= minRequiredDistance;
  const durationMatch = activityDurationMinutes >= minRequiredDuration;
  
  // Log only if there's a potential match or issue
  if (!distanceMatch || !durationMatch) {
    console.log('Match criteria not met:', 
      !distanceMatch ? `distance ${activityDistanceKm}km < ${minRequiredDistance}km` : '',
      !durationMatch ? `duration ${activityDurationMinutes}min < ${minRequiredDuration}min` : ''
    );
  }

  return {
    matches: distanceMatch && durationMatch,
    distanceMatch,
    durationMatch,
    distancePercentage: (activityDistanceKm / session.distance) * 100,
    durationPercentage: (activityDurationMinutes / session.duration) * 100
  };
}
