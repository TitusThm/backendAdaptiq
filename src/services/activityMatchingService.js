import TrainingPlan from "../models/TrainingPlan.js";
import TrainingSession from "../models/TrainingSession.js";

/**
 * Auto-matches completed activities with scheduled training sessions
 *
 * Matching criteria:
 * - Same date and activity type
 * - Session not completed and not linked to another activity
 * - Activity achieves ≥90% of planned distance AND duration
 * - Activity pace not more than 20% slower than planned pace
 * - First matching session wins
 *
 * @param {Object} activity - Created activity (distance in meters, duration in seconds)
 * @param {string} userId - User ID
 * @returns {Object|null} Match result with session/activity details, or null
 */
export async function matchActivityWithSession(activity, userId) {
  try {
    console.log(
      "Auto-match attempt:",
      activity.type,
      "on",
      activity.startTime.toISOString().split("T")[0]
    );

    // Get user's training plan with sessions
    const trainingPlan = await TrainingPlan.findOne({ user: userId }).populate(
      "trainingSessions"
    );

    if (!trainingPlan || !trainingPlan.trainingSessions?.length) {
      console.log("No training plan or sessions found for user");
      return null;
    }

    // Normalize dates for comparison (ignore time)
    const activityDate = new Date(activity.startTime);
    activityDate.setHours(0, 0, 0, 0);

    // Find candidate sessions: same date, same type, not completed, not linked
    const candidateSessions = trainingPlan.trainingSessions.filter(
      (session) => {
        const sessionDate = new Date(session.scheduledDate);
        sessionDate.setHours(0, 0, 0, 0);

        return (
          sessionDate.getTime() === activityDate.getTime() &&
          session.type === activity.type &&
          !session.completed &&
          !session.activity
        );
      }
    );

    if (!candidateSessions.length) {
      return null;
    }

    // Check performance criteria for each candidate (first match wins)
    for (const session of candidateSessions) {
      const matchResult = checkSessionMatch(activity, session);

      if (matchResult.matches) {
        console.log("Auto-match success:", session.title, `(${session.type})`);

        // Update database: mark session completed and link bidirectionally
        await TrainingSession.findByIdAndUpdate(session._id, {
          completed: true,
          activity: activity._id,
        });

        await activity.constructor.findByIdAndUpdate(activity._id, {
          trainingSession: session._id,
        }); // If the session is completed, check if it's the last session of the training plan
        let trainingPlan = null;
        if (session.completed) {
          console.log("Session completed");
          const lastSession = await TrainingSession.findOne({
            user: userId,
          }).sort({ scheduledDate: -1 });
          if (lastSession === session) {
            console.log("Last session completed");
            trainingPlan = await TrainingPlan.findOne({ user: userId });
            if (trainingPlan) {
              // If the training plan exists, mark it as completed
              trainingPlan.completed = true;
              await trainingPlan.save();
            }
          }
        }

        return {
          matched: true,
          session: {
            id: session._id,
            title: session.title,
            type: session.type,
            scheduledDate: session.scheduledDate,
          },
          activity: {
            id: activity._id,
            name: activity.name,
            type: activity.type,
            dataSource: activity.dataSource,
          },
          matchDetails: matchResult,
        };
      }
    }

    console.log("No sessions met the matching criteria");
    return null;
  } catch (error) {
    console.error("Error in matchActivityWithSession:", error);
    return null; // Fail gracefully
  }
}

/**
 * Checks if activity meets session performance criteria (≥90% of planned distance AND duration AND pace not >20% slower)
 *
 * @param {Object} activity - Activity (distance in meters, duration in seconds)
 * @param {Object} session - Session (distance in km, duration in minutes)
 * @returns {Object} Match result with boolean flags and percentages
 */
function checkSessionMatch(activity, session) {
  const tolerance = 0.1; // 10% tolerance (90% minimum required)
  const paceTolerancePercent = 0.2; // 20% slower pace tolerance (no upper limit)

  // Convert units: activity (meters, seconds) → session (km, minutes)
  const activityDurationMinutes = activity.duration / 60;
  const activityDistanceKm = activity.distance / 1000;

  // Calculate 90% thresholds
  const minRequiredDistance = session.distance * (1 - tolerance);
  const minRequiredDuration = session.duration * (1 - tolerance);

  // Check distance and duration criteria
  const distanceMatch = activityDistanceKm >= minRequiredDistance;
  const durationMatch = activityDurationMinutes >= minRequiredDuration;

  // Calculate paces (minutes per km)
  const plannedPace = session.duration / session.distance;
  const actualPace = activityDurationMinutes / activityDistanceKm;

  // Check pace criteria (only lower bound - allow any faster pace)
  const maxAcceptablePace = plannedPace * (1 + paceTolerancePercent);
  const paceMatch = actualPace <= maxAcceptablePace;

  // Log failures for debugging
  if (!distanceMatch || !durationMatch || !paceMatch) {
    const failures = [];
    if (!distanceMatch)
      failures.push(
        `distance ${activityDistanceKm.toFixed(
          2
        )}km < ${minRequiredDistance.toFixed(2)}km`
      );
    if (!durationMatch)
      failures.push(
        `duration ${activityDurationMinutes.toFixed(
          1
        )}min < ${minRequiredDuration.toFixed(1)}min`
      );
    if (!paceMatch)
      failures.push(
        `pace ${actualPace.toFixed(2)}min/km > ${maxAcceptablePace.toFixed(
          2
        )}min/km (too slow)`
      );

    console.log("Match criteria not met:", failures.join(", "));
  }

  return {
    matches: distanceMatch && durationMatch && paceMatch,
    distanceMatch,
    durationMatch,
    paceMatch,
    distancePercentage: (activityDistanceKm / session.distance) * 100,
    durationPercentage: (activityDurationMinutes / session.duration) * 100,
    plannedPace: plannedPace,
    actualPace: actualPace,
    paceDeviation: ((actualPace - plannedPace) / plannedPace) * 100,
  };
}
