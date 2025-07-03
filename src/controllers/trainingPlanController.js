import TrainingPlan from '../models/TrainingPlan.js';
import TrainingSession from '../models/TrainingSession.js';
import { ActivityTypes, HeartRateZones } from '../models/TrainingSession.js';
import OpenAI from "openai";
import dotenv from "dotenv";
import User from '../models/User.js';
import Goal from '../models/Goal.js';
import ical from 'ical-generator';
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const getTrainingPlans = async (req, res) => {
    try {
        console.log('Getting training plan for user:', req.user);
        const userId = req.user.sub;
        
        if (!userId) {
            console.error('No user ID found in token');
            return res.status(401).json({ error: 'User not authenticated' });
        }

        console.log('Fetching training plan for user:', userId);
        const trainingPlan = await TrainingPlan.findOne({ user: userId })
            .populate({
                path: 'trainingSessions',
                options: { sort: { scheduledDate: 1 } }
            })
            .populate('goal')
            .populate('answers');

        if (!trainingPlan) {
            console.log('No training plan found, creating default plan');
            return res.json([]); // Return empty array to trigger mock data creation in frontend
        }

        console.log('Found training plan:', trainingPlan);
        res.json([trainingPlan]); // Wrap in array for backward compatibility with frontend
    } catch (error) {
        console.error('Error in getTrainingPlans:', error);
        res.status(500).json({ error: 'Failed to fetch training plan', details: error.message });
    }
};

export const createTrainingPlan = async (req, res) => {
    try {
        const { scheduledDate, description } = req.body;
        const userId = req.user.sub;

        if (!userId) {
            console.error('No user ID found in token');
            return res.status(401).json({ error: 'User not authenticated' });
        }

        // Call OpenAI with your prompt template and variables
    const openaiResponse = await openai.responses.create({
        prompt: {
          id: "pmpt_6865250f55bc8196841d2c4c14ab562a025a5e49e862b4f6",
          version: "3",
          variables: {
            fitnessstatus: req.body.fitnessstatus,
            workoutfrequency: req.body.workoutfrequency,
            specialevent: req.body.specialevent,
            eventdate: req.body.eventdate,
            sportstoimprove: req.body.sportstoimprove,
            healthissues: req.body.healthissues,
            targettime: req.body.targettime,
            today: new Date().toISOString().split('T')[0],
          }
        }
      });
  
      const planData = openaiResponse.data; // or wherever your API returns its content
  
      // Assume planData contains an array of sessions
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
  
      // Create the new training plan
      const trainingPlan = new TrainingPlan({
        user: userId,
        scheduledDate: new Date(scheduledDate),
        description: description || 'AI-Generated Training Plan',
        trainingSessions
      });
  
      await trainingPlan.save();

                
        // Fetch the complete training plan with all relationships
        const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
            .populate('trainingSessions')
            .populate('goal')
            .populate('answers');

        res.status(201).json(populatedPlan);
    } catch (error) {
        console.error('Error creating/updating training plan:', error);
        res.status(500).json({ error: 'Failed to create/update training plan', details: error.message });
    }
};

export const exportTrainingPlanICS = async (req, res) => {
    try {
        const userId = req.user.sub;
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const trainingPlan = await TrainingPlan.findOne({ user: userId })
            .populate({
                path: 'trainingSessions',
                options: { sort: { scheduledDate: 1 } }
            });

        if (!trainingPlan) {
            return res.status(404).json({ error: 'No training plan found' });
        }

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

            // Ensure start and end are valid dates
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

        res.setHeader('Content-Type', 'text/calendar');
        res.setHeader('Content-Disposition', 'attachment; filename=\"training-schedule.ics\"');
        res.send(calendar.toString());
    } catch (error) {
        console.error('Error exporting training plan as ICS:', error);
        res.status(500).json({ error: 'Failed to export training plan as ICS', details: error.message });
    }
};

export const exportTrainingPlan = async (req, res) => {
    try {
        const userId = req.user.sub;
        
        if (!userId) {
            console.error('No user ID found in token');
            return res.status(401).json({ error: 'User not authenticated' });
        }

        // Get the user's training plan with populated sessions
        const trainingPlan = await TrainingPlan.findOne({ user: userId })
            .populate({
                path: 'trainingSessions',
                options: { sort: { scheduledDate: 1 } }
            });

        if (!trainingPlan) {
            return res.status(404).json({ error: 'No training plan found' });
        }

        // Filter sessions from now until the plan's scheduled date
        const now = new Date();
        const endDate = new Date(trainingPlan.scheduledDate);
        const relevantSessions = trainingPlan.trainingSessions.filter(session => {
            const sessionDate = new Date(session.scheduledDate);
            return sessionDate >= now && sessionDate <= endDate;
        });

        // Create CSV content
        const csvHeader = 'Date,Type,Distance (km),Duration (min),Intensity,Description\n';
        const csvRows = relevantSessions.map(session => {
            const date = new Date(session.scheduledDate).toLocaleDateString('en-CA');
            return `${date},${session.type},${session.distance},${session.duration},${session.intensity},"${session.description}"`;
        });
        const csvContent = csvHeader + csvRows.join('\n');

        // Set headers for file download
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=training-plan.csv');
        
        // Send the CSV content
        res.send(csvContent);
    } catch (error) {
        console.error('Error exporting training plan:', error);
        res.status(500).json({ error: 'Failed to export training plan', details: error.message });
    }
};

// Get the next scheduled (not completed) training session for the current user
export const getNextTrainingSession = async (req, res) => {
    try {
        const userId = req.user.sub;
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        // Find the user's training plan
        const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate({
            path: 'trainingSessions',
            options: { sort: { scheduledDate: 1 } }
        });
        if (!trainingPlan || !trainingPlan.trainingSessions || trainingPlan.trainingSessions.length === 0) {
            return res.status(404).json({ error: 'No training sessions found' });
        }
        // Find the next session: scheduledDate is today or in the future, and not completed
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const nextSession = trainingPlan.trainingSessions.find(session => {
            const sessionDate = new Date(session.scheduledDate);
            // Compare only the date part for today, or any future date
            return ((sessionDate >= today) && !session.completed);
        });
        if (!nextSession) {
            return res.status(404).json({ error: 'No upcoming training session found' });
        }
        res.json(nextSession);
    } catch (error) {
        console.error('Error fetching next training session:', error);
        res.status(500).json({ error: 'Failed to fetch next training session', details: error.message });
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
      today
    } = req.body;

    // Use the OpenAI UI prompt by ID and variables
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

    // The response object may have the JSON in response.output_text or response.output.text
    let planJson = response.output_text || (response.output && response.output.text) || response.text || response;
    if (typeof planJson !== 'string') planJson = JSON.stringify(planJson);
    const planData = JSON.parse(planJson);

    // Import and save the plan for the user
    const userId = req.user.sub;
    const populatedPlan = await importTrainingPlanForUser(userId, planData);

    res.json({
      success: true,
      message: 'Training plan generated and imported successfully',
      trainingPlan: populatedPlan
    });
  } catch (error) {
    console.error("Error generating training plan:", error);
    res.status(500).json({ error: error.message });
  }
};



async function importTrainingPlanForUser(userId, data) {
    console.log('=== Starting Import Process ===');
    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
        console.error('User not found:', userId);
        throw new Error('User not found');
    }
    console.log('User found:', user._id);

    // Check if user already has a training plan
    const existingPlan = await TrainingPlan.findOne({ user: userId });
    if (existingPlan) {
        console.log('User already has a training plan:', existingPlan._id);
        // Delete existing plan and its related data
        await TrainingSession.deleteMany({ trainingPlan: existingPlan._id });
        await Goal.findOneAndDelete({ trainingPlan: existingPlan._id });
        await TrainingPlan.findByIdAndDelete(existingPlan._id);
        console.log('Deleted existing training plan and related data');
    }

    // Get the training plan data from argument
    if (!data || !data.trainingPlan) {
        console.error('Invalid training plan data in argument');
        throw new Error('Missing or invalid training plan data');
    }
    console.log('Training plan data received:', data);

    // Create the training plan first
    console.log('Creating training plan...');
    const trainingPlan = await TrainingPlan.create({
        scheduledDate: new Date(data.trainingPlan.scheduledDate),
        description: data.trainingPlan.description,
        user: userId,
        streak: 0,
        completed: false,
        trainingSessions: [],
        goal: null
    });
    console.log('Created training plan:', trainingPlan._id);

    // Create the training sessions
    console.log('Creating training sessions...');
    const sessions = await Promise.all(
        data.trainingPlan.trainingSessions.map(async (session, index) => {
            try {
                const newSession = await TrainingSession.create({
                    ...session,
                    title: session.title || `Imported Session`,
                    scheduledDate: new Date(session.scheduledDate),
                    trainingPlan: trainingPlan._id
                });
                console.log(`Created session ${index + 1}:`, newSession._id);
                return newSession;
            } catch (sessionError) {
                console.error(`Error creating session ${index + 1}:`, sessionError);
                throw sessionError;
            }
        })
    );
    console.log('Created all training sessions');

    // Update the training plan with session references
    console.log('Updating training plan with session references...');
    await TrainingPlan.findByIdAndUpdate(trainingPlan._id, {
        trainingSessions: sessions.map(s => s._id)
    });
    console.log('Updated training plan with session references');

    // Create and link the goal
    console.log('Creating goal...');
    let goal = await Goal.findOne({ trainingPlan: trainingPlan._id });
    if (goal) {
        // Update existing goal
        console.log('Updating existing goal:', goal._id);
        goal = await Goal.findByIdAndUpdate(goal._id, {
            ...data.trainingPlan.goal,
            startDate: new Date(data.trainingPlan.goal.startDate),
            endDate: new Date(data.trainingPlan.goal.endDate)
        }, { new: true });
    } else {
        // Create new goal
        console.log('Creating new goal');
        goal = await Goal.create({
            ...data.trainingPlan.goal,
            startDate: new Date(data.trainingPlan.goal.startDate),
            endDate: new Date(data.trainingPlan.goal.endDate),
            trainingPlan: trainingPlan._id
        });
    }
    console.log('Goal created/updated:', goal._id);

    // Update the training plan with the goal reference
    console.log('Updating training plan with goal reference...');
    await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { goal: goal._id });
    console.log('Updated training plan with goal reference');

    // Update user's current training plan
    console.log('Updating user with training plan...');
    await User.findByIdAndUpdate(userId, { trainingPlan: trainingPlan._id });
    console.log('Updated user with training plan');

    // Fetch the complete training plan with all relationships
    console.log('Fetching populated training plan...');
    const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
        .populate('trainingSessions')
        .populate('goal')
        .populate('answers');
    console.log('Successfully fetched populated plan');

    console.log('=== Import Process Completed Successfully ===');
    return populatedPlan;
} 