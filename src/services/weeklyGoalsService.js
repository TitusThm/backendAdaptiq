import User from '../models/User.js';
import TrainingPlan from '../models/TrainingPlan.js';
import TrainingSession from '../models/TrainingSession.js';

class WeeklyGoalsService {
  //Get start and end of current week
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

  //Get user's weekly goals and progress based on training sessions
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
          // Add to goals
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
}

export default new WeeklyGoalsService(); 