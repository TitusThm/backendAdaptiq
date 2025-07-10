import weeklyGoalsService from '../services/weeklyGoalsService.js';

/**
 * Controller for handling weekly goals HTTP endpoints
 * 
 * This controller manages weekly goals calculated from training sessions
 * and tracks progress based on completed sessions.
 */

/**
 * Get user's weekly goals and progress based on training sessions
 * 
 * Endpoint: GET /api/weekly-goals
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with weekly goals and progress data
 */
export const getUserWeeklyGoals = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    if (!userId) {
      return res.status(401).json({
        message: "User not authenticated",
        code: "USER_NOT_AUTHENTICATED"
      });
    }

    const weeklyData = await weeklyGoalsService.getUserWeeklyGoals(userId);

    res.status(200).json({
      success: true,
      data: weeklyData
    });
  } catch (error) {
    console.error('Error fetching weekly goals:', error);
    
    const statusCode = error.code === 'USER_NOT_FOUND' ? 404 : 500;
    
    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to fetch weekly goals",
      code: error.code || "WEEKLY_GOALS_FETCH_ERROR"
    });
  }
};

/**
 * Update training session completion status
 * 
 * Endpoint: PUT /api/weekly-goals/session/:sessionId
 * 
 * Request body format:
 * {
 *   "completed": true
 * }
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body containing completion status
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with updated session
 */
export const updateSessionCompletion = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { sessionId } = req.params;
    const { completed } = req.body;
    
    if (!userId) {
      return res.status(401).json({
        message: "User not authenticated",
        code: "USER_NOT_AUTHENTICATED"
      });
    }

    if (typeof completed !== 'boolean') {
      return res.status(400).json({
        message: "Completed status must be a boolean",
        code: "INVALID_COMPLETION_STATUS"
      });
    }

    console.log('Updating session completion:', { sessionId, completed, userId });

    const updatedSession = await weeklyGoalsService.updateSessionCompletion(userId, sessionId, completed);

    res.status(200).json({
      success: true,
      data: updatedSession,
      message: "Session completion status updated successfully"
    });
  } catch (error) {
    console.error('Error updating session completion:', error);
    
    const statusCode = error.code === 'TRAINING_PLAN_NOT_FOUND' || 
                      error.code === 'SESSION_NOT_FOUND' ? 404 : 
                      error.code === 'INVALID_COMPLETION_STATUS' ? 400 : 500;
    
    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to update session completion",
      code: error.code || "SESSION_UPDATE_ERROR"
    });
  }
}; 