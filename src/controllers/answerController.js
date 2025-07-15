import answerService from '../services/answerService.js';
import User from '../models/User.js';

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
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body containing answers array
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with created answers or error message
 */
export async function submitAnswers(req, res) {
  try {
    const { answers } = req.body;
    const userId = req.user.sub;

    // Get user's training plan to associate answers with
    const user = await User.findById(userId).populate('trainingPlan');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Add user ID and trainingPlan to each answer
    // TrainingPlan is derived from user relationship, not trusted from frontend
    const answersWithUserAndPlan = answers.map(answer => ({
      ...answer,
      user: userId,
      trainingPlan: user.trainingPlan ? user.trainingPlan._id : null
    }));

    // Delete existing answers for this user before saving new ones
    await answerService.deleteUserAnswers(userId);

    // Save new answers
    const savedAnswers = await answerService.createAnswers(answersWithUserAndPlan);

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