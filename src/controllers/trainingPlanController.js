import TrainingPlan from '../models/TrainingPlan.js';
import { ActivityTypes } from '../models/TrainingSession.js';

export const getTrainingPlans = async (req, res) => {
    try {
        console.log('Getting training plans for user:', req.user);
        const userId = req.user.sub;
        
        if (!userId) {
            console.error('No user ID found in token');
            return res.status(401).json({ error: 'User not authenticated' });
        }

        console.log('Fetching training plans for user:', userId);
        const trainingPlans = await TrainingPlan.find({ user: userId })
            .populate('goal')
            .populate('trainingSessions')
            .populate('answers');
        console.log('Found training plans:', trainingPlans);
        res.json(trainingPlans);
    } catch (error) {
        console.error('Error in getTrainingPlans:', error);
        res.status(500).json({ error: 'Failed to fetch training plans', details: error.message });
    }
};

export const createTrainingPlan = async (req, res) => {
    try {
        const { type, scheduledDate, description, duration } = req.body;
        const userId = req.user.sub;

        if (!userId) {
            console.error('No user ID found in token');
            return res.status(401).json({ error: 'User not authenticated' });
        }

        console.log('Creating training plan for user:', userId);
        
        // Create the training plan - relationships will be created automatically
        const trainingPlan = new TrainingPlan({
            type: type || ActivityTypes.RUNNING,
            duration: duration || 30,
            scheduledDate: new Date(scheduledDate),
            description: description || 'Easy Run',
            user: userId
        });

        await trainingPlan.save();
        
        // Fetch the complete training plan with all relationships
        const populatedPlan = await TrainingPlan.findById(trainingPlan._id)
            .populate('goal')
            .populate('trainingSessions')
            .populate('answers');

        res.status(201).json(populatedPlan);
    } catch (error) {
        console.error('Error creating training plan:', error);
        res.status(500).json({ error: 'Failed to create training plan', details: error.message });
    }
}; 