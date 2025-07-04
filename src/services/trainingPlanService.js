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

export async function createTrainingPlanForUser(userId, body) {
  const { scheduledDate, description } = body;
  // Call OpenAI with your prompt template and variables
  const openaiResponse = await openai.responses.create({
    prompt: {
      id: "pmpt_6865250f55bc8196841d2c4c14ab562a025a5e49e862b4f6",
      version: "3",
      variables: {
        fitnessstatus: body.fitnessstatus,
        workoutfrequency: body.workoutfrequency,
        specialevent: body.specialevent,
        eventdate: body.eventdate,
        sportstoimprove: body.sportstoimprove,
        healthissues: body.healthissues,
        targettime: body.targettime,
        today: new Date().toISOString().split('T')[0],
      }
    }
  });
  const planData = openaiResponse.data;
  const trainingSessions = await Promise.all(
    planData.sessions.map(async session => {
      const newSession = new TrainingSession({
        user: userId,
        type: session.type,
        distance: session.distance,
        duration: session.duration,
        intensity: session.intensity,
        description: session.description,
        scheduledDate: new Date(session.date),
        completed: false
      });
      await newSession.save();
      return newSession._id;
    })
  );
  const trainingPlan = new TrainingPlan({
    user: userId,
    scheduledDate: new Date(scheduledDate),
    description: description || 'AI-Generated Training Plan',
    trainingSessions
  });
  await trainingPlan.save();
  const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
    .populate('trainingSessions')
    .populate('goal')
    .populate('answers');
  return populatedPlan;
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

export async function exportTrainingPlanCSVForUser(userId) {
  const trainingPlan = await TrainingPlan.findOne({ user: userId })
    .populate({
      path: 'trainingSessions',
      options: { sort: { scheduledDate: 1 } }
    });
  if (!trainingPlan) throw new Error('No training plan found');
  const now = new Date();
  const endDate = new Date(trainingPlan.scheduledDate);
  const relevantSessions = trainingPlan.trainingSessions.filter(session => {
    const sessionDate = new Date(session.scheduledDate);
    return sessionDate >= now && sessionDate <= endDate;
  });
  const csvHeader = 'Date,Type,Distance (km),Duration (min),Intensity,Description\n';
  const csvRows = relevantSessions.map(session => {
    const date = new Date(session.scheduledDate).toLocaleDateString('en-CA');
    return `${date},${session.type},${session.distance},${session.duration},${session.intensity},"${session.description}"`;
  });
  return csvHeader + csvRows.join('\n');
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
      version: "10",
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
