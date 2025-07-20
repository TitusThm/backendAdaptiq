import Notification from "../models/Notification.js";

/**
 * Service for managing in-app notifications
 */

/**
 * Get user's notifications with pagination
 */
export const getUserNotifications = async (userId, options = {}) => {
  const { page = 1, limit = 20 } = options;
  
  try {
    // Get notifications with pagination
    const notifications = await Notification.find({ user: userId })
      .sort({ createdAt: -1 }) // Most recent first
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean(); // Return plain objects for better performance
    
    // Get unread count
    const unreadCount = await Notification.countDocuments({ 
      user: userId, 
      read: false 
    });
    
    return {
      notifications,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: notifications.length
      }
    };
  } catch (error) {
    throw new Error(`Failed to fetch notifications: ${error.message}`);
  }
};

/**
 * Mark a single notification as read
 */
export const markNotificationAsRead = async (notificationId, userId) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId }, // Ensure user owns the notification
      { read: true },
      { new: true }
    );
    
    if (!notification) {
      throw new Error('Notification not found');
    }
    
    return notification;
  } catch (error) {
    throw new Error(`Failed to mark notification as read: ${error.message}`);
  }
};

/**
 * Mark all user's notifications as read
 */
export const markAllNotificationsAsRead = async (userId) => {
  try {
    const result = await Notification.updateMany(
      { user: userId, read: false },
      { read: true }
    );
    
    return {
      modifiedCount: result.modifiedCount
    };
  } catch (error) {
    throw new Error(`Failed to mark all notifications as read: ${error.message}`);
  }
};

/**
 * Delete a notification
 */
export const deleteNotification = async (notificationId, userId) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      user: userId // Ensure user owns the notification
    });
    
    if (!notification) {
      throw new Error('Notification not found');
    }
    
    return notification;
  } catch (error) {
    throw new Error(`Failed to delete notification: ${error.message}`);
  }
};

/**
 * Get unread notification count for a user
 */
export const getUnreadNotificationCount = async (userId) => {
  try {
    const unreadCount = await Notification.countDocuments({ 
      user: userId, 
      read: false 
    });
    
    return unreadCount;
  } catch (error) {
    throw new Error(`Failed to fetch unread count: ${error.message}`);
  }
};

/**
 * Create a new notification (for use by other services)
 */
export const createNotification = async (notificationData) => {
  try {
    const notification = new Notification(notificationData);
    return await notification.save();
  } catch (error) {
    throw new Error(`Failed to create notification: ${error.message}`);
  }
}; 