import answerService from '../services/answerService.js';

/**
 * Submit multiple answers for a questionnaire
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export async function submitAnswers(req, res) {
  try {
    const { answers } = req.body;
    const savedAnswers = await answerService.createAnswers(answers);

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
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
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