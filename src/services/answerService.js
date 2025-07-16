import Answer from '../models/Answer.js';

/**
 * Service class for handling questionnaire answer-related business logic
 * 
 * This service manages the storage and retrieval of answers from the fitness questionnaire.
 * The questionnaire is used to gather information about users' fitness levels, goals,
 * and preferences to create personalized training plans.
 * 
 * Each answer is associated with a specific training plan, and multiple answers
 * can be submitted together as part of completing the questionnaire.
 */
class AnswerService {
  /**
   * Create multiple answers for a training plan's questionnaire
   * 
   * @param {Array} answers - Array of answer objects with the following structure:
   * [
   *   {
   *     question: string,    // The question identifier (e.g., 'fitnessStatus', 'workoutFrequency')
   *     answer: string,      // The user's response (formatted as string)
   *     trainingPlan: string // MongoDB ObjectId of the associated training plan
   *   }
   * ]
   * 
   * Expected question types include:
   * - fitnessStatus (beginner, intermediate, professional)
   * - workoutFrequency (1-2, 3-4, 5+)
   * - specialEvent (marathon, competition, none)
   * - eventDate (ISO date string, if specialEvent is not 'none')
   * - sportsToImprove (array of sports, if no special event)
   * - healthIssues (string description or null)
   * - stravaConnection (boolean)
   * 
   * @returns {Promise<Array>} - Array of created answer documents
   * @throws {Error} If validation fails or database operation fails
   */
  async createAnswers(answers) {
    try {
      // Validate answer format and required fields
      this.validateAnswers(answers);
      
      // Create all answers in a single operation for better performance
      const savedAnswers = await Answer.insertMany(answers);
      return savedAnswers;
    } catch (error) {
      throw new Error(`Failed to create answers: ${error.message}`);
    }
  }

  /**
   * Delete all answers for a specific user
   * 
   * @param {string} userId - MongoDB ObjectId of the user
   * @returns {Promise<void>}
   * @throws {Error} If database operation fails
   */
  async deleteUserAnswers(userId) {
    try {
      await Answer.deleteMany({ user: userId });
    } catch (error) {
      throw new Error(`Failed to delete user answers: ${error.message}`);
    }
  }

  /**
   * Check if a user has any answers
   * 
   * @param {string} userId - MongoDB ObjectId of the user
   * @returns {Promise<boolean>} - True if user has answers, false otherwise
   * @throws {Error} If database operation fails
   */
  async hasUserAnswers(userId) {
    try {
      const count = await Answer.countDocuments({ user: userId });
      return count > 0;
    } catch (error) {
      throw new Error(`Failed to check user answers: ${error.message}`);
    }
  }

  /**
   * Get all answers for a specific user
   * 
   * @param {string} userId - MongoDB ObjectId of the user
   * @returns {Promise<Array>} - Array of answer documents
   * @throws {Error} If database operation fails
   */
  async getUserAnswers(userId) {
    try {
      const answers = await Answer.find({ user: userId })
        .sort({ createdAt: -1 });
      return answers;
    } catch (error) {
      throw new Error(`Failed to fetch user answers: ${error.message}`);
    }
  }

  /**
   * Get all answers for a specific training plan
   * 
   * Retrieves all questionnaire answers associated with a training plan,
   * ordered by creation date (newest first). This is useful for:
   * - Reviewing user's questionnaire responses
   * - Adjusting training plans based on user preferences
   * - Tracking changes in user's fitness goals
   * 
   * @param {string} trainingPlanId - MongoDB ObjectId of the training plan
   * @returns {Promise<Array>} - Array of answer documents
   * @throws {Error} If database operation fails
   */
  async getAnswersByTrainingPlan(trainingPlanId) {
    try {
      const answers = await Answer.find({ trainingPlan: trainingPlanId })
        .sort({ createdAt: -1 });
      return answers;
    } catch (error) {
      throw new Error(`Failed to fetch answers: ${error.message}`);
    }
  }

  /**
   * Validate array of questionnaire answers
   * 
   * Ensures that:
   * 1. The answers parameter is an array
   * 2. Each answer object has required fields:
   *    - question: identifies which question is being answered
   *    - answer: the user's response (converted to string)
   *    - trainingPlan: reference to the associated training plan (optional for initial questionnaire)
   * 
   * @param {Array} answers - Array of answer objects to validate
   * @throws {Error} If validation fails
   */
  validateAnswers(answers) {
    if (!Array.isArray(answers)) {
      throw new Error('Answers must be provided as an array');
    }

    const invalidAnswers = answers.filter(answer => 
      !answer || 
      !answer.question || 
      !answer.answer
    );

    if (invalidAnswers.length > 0) {
      throw new Error('Invalid answer format');
    }
  }
}

export default new AnswerService(); 