import Answer from '../models/Answer.js';

/**
 * Service class for handling answer-related business logic
 */
class AnswerService {
  /**
   * Create multiple answers for a training plan
   * @param {Array} answers - Array of answer objects
   * @returns {Promise<Array>} - Array of created answers
   */
  async createAnswers(answers) {
    try {
      // Validate answer format
      this.validateAnswers(answers);
      
      // Create all answers in a single operation
      const savedAnswers = await Answer.insertMany(answers);
      return savedAnswers;
    } catch (error) {
      throw new Error(`Failed to create answers: ${error.message}`);
    }
  }

  /**
   * Get all answers for a specific training plan
   * @param {string} trainingPlanId - ID of the training plan
   * @returns {Promise<Array>} - Array of answers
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
   * Validate array of answers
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
      !answer.answer || 
      !answer.trainingPlan
    );

    if (invalidAnswers.length > 0) {
      throw new Error('Invalid answer format');
    }
  }
}

export default new AnswerService(); 