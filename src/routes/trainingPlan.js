import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import TrainingPlan from '../models/TrainingPlan.js';
import TrainingSession from '../models/TrainingSession.js';
import Goal from '../models/Goal.js';
import { verifyToken } from '../middleware/verifyToken.js';
import User from '../models/User.js';
import { getNextTrainingSession } from '../controllers/trainingPlanController.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get all training plans for the current user
router.get('/', verifyToken, async (req, res) => {
    try {
        const userId = req.user.sub;
        console.log('Fetching training plans for user:', userId);
        
        const trainingPlan = await TrainingPlan.findOne({ user: userId })
            .populate({
                path: 'trainingSessions',
                options: { sort: { scheduledDate: 1 } }
            })
            .populate('goal')
            .populate('answers');

        if (!trainingPlan) {
            console.log('No training plan found for user:', userId);
            return res.json([]); // Return empty array if no plan exists
        }

        console.log('Found training plan:', trainingPlan._id);
        res.json([trainingPlan]); // Wrap in array for frontend compatibility
    } catch (error) {
        console.error('Error fetching training plans:', error);
        res.status(500).json({ error: 'Failed to fetch training plans', details: error.message });
    }
});

// Create a new training plan
router.post('/', verifyToken, async (req, res) => {
    try {
        const { scheduledDate, description } = req.body;
        const userId = req.user.sub;
        console.log('Creating training plan for user:', userId);

        if (!userId) {
            console.log('No user ID found in token');
            return res.status(401).json({ error: 'User not authenticated' });
        }

        // Check if user already has a training plan
        let trainingPlan = await TrainingPlan.findOne({ user: userId });
        
        if (!trainingPlan) {
            console.log('Creating new training plan for user:', userId);
            // Create new training plan if none exists
            trainingPlan = new TrainingPlan({
                user: userId,
                scheduledDate: new Date(scheduledDate),
                description: description || 'Training Plan',
                trainingSessions: []
            });

            // Create default training session
            const session = new TrainingSession({
                type: 'RUNNING',
                title: 'Easy Run',
                duration: 30,
                distance: 5.0,
                scheduledDate: new Date(scheduledDate),
                intensity: 'ZONE2',
                description: 'Easy Run',
                trainingPlan: trainingPlan._id
            });
            await session.save();

            // Add session to training plan
            trainingPlan.trainingSessions.push(session._id);
            await trainingPlan.save();

            // Update user's current training plan
            await User.findByIdAndUpdate(userId, { trainingPlan: trainingPlan._id });
            console.log('Created new training plan:', trainingPlan._id);
        } else {
            console.log('User already has a training plan:', trainingPlan._id);
        }

        // Fetch the complete training plan with all relationships
        const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
            .populate('trainingSessions')
            .populate('goal')
            .populate('answers');

        res.status(201).json(populatedPlan);
    } catch (error) {
        console.error('Error creating training plan:', error);
        res.status(500).json({ error: 'Failed to create training plan', details: error.message });
    }
});

// Import training plan from JSON for current user
router.post('/import-from-json', verifyToken, async (req, res) => {
    try {
        // Get the current user from the auth token
        const userId = req.user.sub;
        console.log('=== Starting Import Process ===');
        console.log('User ID:', userId);

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            console.error('User not found:', userId);
            return res.status(404).json({
                success: false,
                message: 'User not found',
                error: 'User not found'
            });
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

        // Get the training plan data from request body
        const data = req.body;
        if (!data || !data.trainingPlan) {
            console.error('Invalid training plan data in request body');
            return res.status(400).json({
                success: false,
                message: 'Invalid training plan data',
                error: 'Missing or invalid training plan data'
            });
        }
        console.log('Training plan data received:', data);

        try {
            // Create the training plan first
            console.log('Creating training plan...');
            const trainingPlan = await TrainingPlan.create({
                scheduledDate: new Date(data.trainingPlan.scheduledDate),
                description: data.trainingPlan.description,
                user: userId,
                streak: 0,
                completed: false,
                trainingSessions: [], // Start with empty sessions array
                goal: null // We'll add the goal later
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
            // Check if a goal already exists for this training plan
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
            res.json({
                success: true,
                message: 'Training plan imported successfully',
                trainingPlan: populatedPlan
            });

        } catch (operationError) {
            console.error('Error during import operation:', operationError);
            // If we get an error during the import process, try to clean up any created data
            try {
                // Find and delete any training plans that might have been created
                const createdPlan = await TrainingPlan.findOne({ user: userId });
                if (createdPlan) {
                    // Delete associated sessions and goal
                    await TrainingSession.deleteMany({ trainingPlan: createdPlan._id });
                    await Goal.findOneAndDelete({ trainingPlan: createdPlan._id });
                    await TrainingPlan.findByIdAndDelete(createdPlan._id);
                }
                console.log('Cleaned up partially created data');
            } catch (cleanupError) {
                console.error('Error during cleanup:', cleanupError);
            }
            throw operationError;
        }

    } catch (error) {
        console.error('=== Import Process Failed ===');
        console.error('Error type:', error.name);
        console.error('Error message:', error.message);
        console.error('Stack trace:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error importing training plan',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Add route to get the next scheduled training session for the current user
router.get('/next-session', verifyToken, getNextTrainingSession);

export default router; 