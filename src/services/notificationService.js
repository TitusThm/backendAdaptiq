import nodemailer from "nodemailer";
import TrainingPlan from "../models/TrainingPlan.js";
import TrainingSession from "../models/TrainingSession.js";
import User from "../models/User.js";
import mongoose from "mongoose";

/**
 * Sends email notifications to users about their training sessions scheduled for tomorrow
 */
export async function sendDailyTrainingNotifications() {
  let connection;
  try {
    // Establish MongoDB connection if not already connected
    if (mongoose.connection.readyState !== 1) {
      connection = await mongoose.connect(process.env.MONGODB_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      console.log("MongoDB connected for notifications");
    }

    // Calculate tomorrow's date range
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

    // Setup email transport
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });

    // Find all training plans with sessions scheduled for tomorrow
    const trainingPlans = await TrainingPlan.find()
      .populate({
        path: "trainingSessions",
        model: TrainingSession,
        match: {
          scheduledDate: {
            $gte: tomorrow,
            $lt: dayAfterTomorrow,
          },
          completed: false,
        },
      })
      .populate({
        path: "user",
        model: User,
        select: "email firstName lastName notifications",
      });

    // Filter plans with sessions tomorrow and send emails
    for (const plan of trainingPlans) {
      if (
        plan.trainingSessions.length > 0 &&
        plan.user &&
        plan.user.email &&
        plan.user.notifications
      ) {
        for (const session of plan.trainingSessions) {
          // Format session time
          const sessionTime = new Date(session.scheduledDate);
          const timeString = sessionTime.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          });

          // Format duration
          const durationHours = Math.floor(session.duration / 60);
          const durationMinutes = session.duration % 60;
          const durationString =
            durationHours > 0
              ? `${durationHours}h ${durationMinutes}min`
              : `${durationMinutes}min`;

          // Format distance if available
          const distanceString = session.distance
            ? `${session.distance}km`
            : "";

          // Prepare email content
          const mailOptions = {
            from: process.env.EMAIL,
            to: plan.user.email,
            subject: `Your Training Session Tomorrow - AdaptiQ`,
            html: `
                            <h2>Hey ${plan.user.firstName},</h2>
                            <p>Here's your training session for tomorrow:</p>
                            <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                                <h3 style="color: #2c3e50; margin-top: 0;">${
                                  session.title
                                }</h3>
                                <ul style="list-style: none; padding: 0;">
                                    <li><strong>Type:</strong> ${
                                      session.type
                                    }</li>
                                    <li><strong>Time:</strong> ${timeString}</li>
                                    <li><strong>Duration:</strong> ${durationString}</li>
                                    ${
                                      distanceString
                                        ? `<li><strong>Distance:</strong> ${distanceString}</li>`
                                        : ""
                                    }
                                </ul>
                                ${
                                  session.description
                                    ? `
                                <div style="margin-top: 15px;">
                                    <strong>Description:</strong><br>
                                    ${session.description}
                                </div>`
                                    : ""
                                }
                            </div>
                            <p>Get ready for your workout tomorrow! 💪</p>
                            <p style="color: #666; font-size: 0.9em;">
                                - Your AdaptiQ Training Team
                            </p>
                        `,
          };

          // Send email
          await transporter.sendMail(mailOptions);
          console.log(
            `Training notification sent to ${plan.user.email} for tomorrow's session`
          );
        }
      }
    }

    return {
      message: "Daily training notifications for tomorrow sent successfully",
      code: "NOTIFICATIONS_SENT",
    };
  } catch (error) {
    console.error("Error sending daily training notifications:", error);
    throw {
      message: "Failed to send training notifications",
      code: "NOTIFICATION_ERROR",
    };
  } finally {
    // Close the connection if we opened it
    if (connection) {
      await mongoose.disconnect();
      console.log("MongoDB disconnected after notifications");
    }
  }
}
