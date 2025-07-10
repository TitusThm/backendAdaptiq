import { logger, schedules } from "@trigger.dev/sdk/v3";
import { sendDailyTrainingNotifications } from "../services/notificationService.js";

export const sendTrainingReminders = schedules.task({
  id: "daily-training-notifications",
  // Run at 5 AM every day
  cron: "13 12 * 12 *",
  maxDuration: 300, // 5 minutes max duration
  run: async () => {
    logger.info("Starting daily training notifications");

    try {
      const result = await sendDailyTrainingNotifications();
      logger.info("Training notifications sent successfully", result);
    } catch (error) {
      logger.error("Failed to send training notifications", error);
      throw error; // Re-throw to mark the task as failed
    }
  },
});