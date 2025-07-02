import TrainingPlan from '../models/TrainingPlan.js';
import TrainingSession from '../models/TrainingSession.js';
import { ActivityTypes, HeartRateZones } from '../models/TrainingSession.js';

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

        console.log('Creating/updating training plan for user:', userId);
        
        // Check if user already has a training plan
        let trainingPlan = await TrainingPlan.findOne({ user: userId });
        
        if (!trainingPlan) {
            // Create new training plan if none exists
            trainingPlan = new TrainingPlan({
                user: userId,
                scheduledDate: new Date(scheduledDate),
                description: description || 'Training Plan',
                trainingSessions: []
            });
        }

        // Create default training session for the plan
        const session = new TrainingSession({
            type: ActivityTypes.RUNNING,
            title: 'Easy Run',
            duration: 30,
            distance: 5.0, // 5km for a default easy run
            scheduledDate: new Date(scheduledDate),
            intensity: HeartRateZones.ZONE2,
            description: 'Easy Run',
            trainingPlan: trainingPlan._id
        });
        await session.save();

        // Add session to training plan
        trainingPlan.trainingSessions.push(session._id);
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