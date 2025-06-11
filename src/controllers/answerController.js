import answerService from '../services/answerService.js';
import User from '../models/User.js';

/**
 * Controller for handling questionnaire-related HTTP endpoints
 * 
 * This controller manages the submission and retrieval of fitness questionnaire answers.
 * The questionnaire is a key component of the application that:
 * 1. Gathers user fitness information
 * 2. Determines user goals and preferences
 * 3. Helps create personalized training plans
 * 
 * The questionnaire flow includes questions about:
 * - Current fitness status
 * - Workout frequency
 * - Special events (marathons, competitions)
 * - Health issues or limitations
 * - Sports preferences
 * - Strava integration preferences
 */

/**
 * Get all answers for the current user
 * 
 * Endpoint: GET /api/answers/user
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with user's answers
 */
export async function getUserAnswers(req, res) {
  try {
    const userId = req.user.sub;
    const answers = await answerService.getUserAnswers(userId);

    res.status(200).json({
      success: true,
      data: answers,
    });
  } catch (error) {
    console.error('Error fetching user answers:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Check if a user has completed the questionnaire
 * 
 * Endpoint: GET /api/answers/check-completion
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} JSON response indicating if user has answers
 */
export async function checkUserAnswers(req, res) {
  try {
    const userId = req.user.sub;
    const hasAnswers = await answerService.hasUserAnswers(userId);

    res.status(200).json({
      success: true,
      hasAnswers,
    });
  } catch (error) {
    console.error('Error checking user answers:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Submit multiple answers for a questionnaire
 * 
 * Endpoint: POST /api/answers
 * 
 * Request body format:
 * {
 *   "answers": [
 *     {
 *       "question": "fitnessStatus",
 *       "answer": "beginner",
 *       "trainingPlan": "trainingPlanId"
 *     },
 *     {
 *       "question": "workoutFrequency",
 *       "answer": "3-4",
 *       "trainingPlan": "trainingPlanId"
 *     }
 *     // ... more answers
 *   ]
 * }
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body containing answers array
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with created answers or error message
 */
export async function submitAnswers(req, res) {
  try {
    const { answers } = req.body;
    const userId = req.user.sub;

    // Add user ID to each answer
    const answersWithUser = answers.map(answer => ({
      ...answer,
      user: userId
    }));

    // Delete existing answers for this user before saving new ones
    await answerService.deleteUserAnswers(userId);

    // Save new answers
    const savedAnswers = await answerService.createAnswers(answersWithUser);

    // Update user to mark questionnaire as completed
    await User.findByIdAndUpdate(userId, { hasCompletedQuestionnaire: true });

    res.status(201).json({
      success: true,
      data: savedAnswers,
      message: 'Answers submitted successfully'
    });
  } catch (error) {
    console.error('Error submitting answers:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Get all answers for a specific training plan
 * 
 * Endpoint: GET /api/answers?trainingPlanId=:id
 * 
 * Used to:
 * - Review questionnaire responses
 * - Load previous answers for editing
 * - Analyze user preferences for training plan adjustments
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.query - Query parameters
 * @param {string} req.query.trainingPlanId - ID of the training plan to fetch answers for
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with answers or error message
 */
export async function getTrainingPlanAnswers(req, res) {
  try {
    const { trainingPlanId } = req.query;

    if (!trainingPlanId) {
      return res.status(400).json({
        success: false,
        message: 'Training plan ID is required as a query parameter'
      });
    }

    const answers = await answerService.getAnswersByTrainingPlan(trainingPlanId);

    res.status(200).json({
      success: true,
      data: answers,
      message: 'Answers retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching answers:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
}