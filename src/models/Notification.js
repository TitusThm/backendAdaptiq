import mongoose from "mongoose";

// Notification types enum
export const NotificationTypes = {
  AUTO_MATCH: "AUTO_MATCH",
  GOAL_ACHIEVED: "GOAL_ACHIEVED",
  REMINDER: "REMINDER",
  SYSTEM: "SYSTEM",
  ACHIEVEMENT: "ACHIEVEMENT",
};

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true, // Index for efficient user queries
  },
  type: {
    type: String,
    enum: Object.values(NotificationTypes),
    required: true,
  },
  title: {
    type: String,
    required: true,
    maxLength: 100,
  },
  message: {
    type: String,
    required: true,
    maxLength: 500,
  },
  data: {
    type: mongoose.Schema.Types.Mixed, // Optional context data
    default: {},
  },
  read: {
    type: Boolean,
    default: false,
    index: true, // Index for filtering unread notifications
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true, // Index for sorting by date
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    index: { expireAfterSeconds: 0 }, // MongoDB TTL index for auto-cleanup
  },
});

// Compound index for efficient user + read status queries
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

// Static method to create auto-match notification
notificationSchema.statics.createAutoMatchNotification = async function (
  userId,
  matchResult
) {
  const sessionType = matchResult.session.type.toLowerCase();
  const dataSource =
    matchResult.activity.dataSource === "STRAVA" ? "via Strava" : "manually";

  return this.create({
    user: userId,
    type: NotificationTypes.AUTO_MATCH,
    title: "Session Auto-Matched!",
    message: `We marked your ${sessionType} session as done, as you added a matching activity ${dataSource}.`,
    data: {
      sessionId: matchResult.session.id,
      activityId: matchResult.activity.id,
      sessionTitle: matchResult.session.title,
      activityName: matchResult.activity.name,
    },
  });
};

notificationSchema.statics.createAchievementNotification = async function (
  userId,
  achievement
) {
  return this.create({
    user: userId,
    type: NotificationTypes.ACHIEVEMENT,
    title: achievement.name,
    message: "You've unlocked a new achievement!",
    data: {
      achievement: achievement,
    },
  });
};

// Instance method to mark as read
notificationSchema.methods.markAsRead = function () {
  this.read = true;
  return this.save();
};

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
