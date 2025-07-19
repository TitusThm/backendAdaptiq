import User from '../models/User.js';
import TrainingPlan from '../models/TrainingPlan.js';
import TrainingSession from '../models/TrainingSession.js';

/**
 * Service for managing user weekly goals based on training sessions
 * 
 * This service calculates weekly goals from scheduled training sessions
 * and tracks progress based on completed sessions.
 */
class WeeklyGoalsService {
  /**
   * Get start and end of current week (Monday to Sunday)
   * 
   * @returns {Object} - Object with start and end dates
   */
  getWeekRange() {
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = (day === 0 ? -6 : 1) - day; // Sunday is 0
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return { start: monday, end: sunday };
  }

  /**
   * Get user's weekly goals and progress based on training sessions
   * 
   * @param {string} userId - The user's ID
   * @returns {Promise<Object>} - Weekly goals and progress data
   * @throws {Error} If user not found or database error
   */
  async getUserWeeklyGoals(userId) {
    try {
      const user = await User.findById(userId);
      
      if (!user) {
        throw {
          message: "User not found",
          code: "USER_NOT_FOUND"
        };
      }

      // Get current week range
      const { start, end } = this.getWeekRange();

      // Get user's training plan
      const trainingPlan = await TrainingPlan.findOne({ user: userId })
        .populate('trainingSessions');

      if (!trainingPlan || !trainingPlan.trainingSessions) {
        // No training plan, return default structure
        return {
          goals: {
            RUNNING: 0,
            CYCLING: 0,
            SWIMMING: 0,
            MULTI_SPORT: 0
          },
          completed: {
            RUNNING: 0,
            CYCLING: 0,
            SWIMMING: 0,
            MULTI_SPORT: 0
          },
          progress: {
            RUNNING: 0,
            CYCLING: 0,
            SWIMMING: 0,
            MULTI_SPORT: 0
          }
        };
      }

      // Filter sessions for current week
      const weekSessions = trainingPlan.trainingSessions.filter(session => {
        const sessionDate = new Date(session.scheduledDate);
        return sessionDate >= start && sessionDate <= end;
      });

      // Calculate goals (sum of all planned sessions this week)
      const goals = { RUNNING: 0, CYCLING: 0, SWIMMING: 0, MULTI_SPORT: 0 };
      const completed = { RUNNING: 0, CYCLING: 0, SWIMMING: 0, MULTI_SPORT: 0 };

      weekSessions.forEach(session => {
        if (goals.hasOwnProperty(session.type)) {
          // Add to goals (planned distance)
          goals[session.type] += session.distance || 0;
          
          // Add to completed if session is marked as completed
          if (session.completed) {
            completed[session.type] += session.distance || 0;
          }
        }
      });

      // Calculate progress percentages
      const progress = {};
      Object.keys(goals).forEach(type => {
        progress[type] = goals[type] > 0 ? Math.round((completed[type] / goals[type]) * 100) : 0;
      });

      return {
        goals,
        completed,
        progress,
        weekRange: { start, end },
        totalSessions: weekSessions.length,
        completedSessions: weekSessions.filter(s => s.completed).length
      };

    } catch (error) {
      throw {
        message: error.message || "Failed to fetch weekly goals",
        code: error.code || "WEEKLY_GOALS_FETCH_ERROR"
      };
    }
  }

  /**
   * Update training session completion status
   * 
   * @param {string} userId - The user's ID
   * @param {string} sessionId - The training session ID
   * @param {boolean} completed - Completion status
   * @returns {Promise<Object>} - Updated session with potential plan completion info
   * @throws {Error} If session not found or unauthorized
   */
  async updateSessionCompletion(userId, sessionId, completed) {
    try {
      // Find the training plan for this user
      const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate('trainingSessions');
      
      if (!trainingPlan) {
        throw {
          message: "Training plan not found",
          code: "TRAINING_PLAN_NOT_FOUND"
        };
      }

      // Find and update the session
      const session = await TrainingSession.findOne({
        _id: sessionId,
        trainingPlan: trainingPlan._id
      });

      if (!session) {
        throw {
          message: "Training session not found or unauthorized",
          code: "SESSION_NOT_FOUND"
        };
      }

      session.completed = completed;
      await session.save();

      // If session was marked as completed, check if this is the last session in the plan
      if (completed === true && !trainingPlan.completed) {
        // Find the session with the latest scheduled date (the last session)
        const lastSession = trainingPlan.trainingSessions.reduce((latest, current) => {
          return new Date(current.scheduledDate) > new Date(latest.scheduledDate) ? current : latest;
        });

        // If the session being completed is the last session, mark the training plan as completed
        if (lastSession._id.toString() === sessionId) {
          await TrainingPlan.findByIdAndUpdate(trainingPlan._id, { completed: true });
          console.log(`Training plan ${trainingPlan._id} marked as completed for user ${userId} - last session completed`);
          
          // Return session with plan completion flag
          return {
            ...session.toObject(),
            trainingPlanCompleted: true
          };
        }
      }

      return session;

    } catch (error) {
      throw {
        message: error.message || "Failed to update session completion",
        code: error.code || "SESSION_UPDATE_ERROR"
      };
    }
  }
}

export default new WeeklyGoalsService(); 