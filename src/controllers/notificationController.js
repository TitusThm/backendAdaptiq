import Notification from "../models/Notification.js";

// Get user's notifications (with pagination and filtering)
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { 
      page = 1, 
      limit = 20, 
      unreadOnly = false 
    } = req.query;
    
    // Build query filter
    const filter = { user: userId };
    if (unreadOnly === 'true') {
      filter.read = false;
    }
    
    // Get notifications with pagination
    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 }) // Most recent first
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean(); // Return plain objects for better performance
    
    // Get unread count
    const unreadCount = await Notification.countDocuments({ 
      user: userId, 
      read: false 
    });
    
    res.json({
      notifications,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: notifications.length
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ 
      message: 'Failed to fetch notifications',
      error: error.message 
    });
  }
};

// Mark a single notification as read
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.sub;
    
    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: userId }, // Ensure user owns the notification
      { read: true },
      { new: true }
    );
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.json({ message: 'Notification marked as read', notification });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ 
      message: 'Failed to mark notification as read',
      error: error.message 
    });
  }
};

// Mark all notifications as read
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    const result = await Notification.updateMany(
      { user: userId, read: false },
      { read: true }
    );
    
    res.json({ 
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount 
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ 
      message: 'Failed to mark all notifications as read',
      error: error.message 
    });
  }
};

// Delete a notification
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.sub;
    
    const notification = await Notification.findOneAndDelete({
      _id: id,
      user: userId // Ensure user owns the notification
    });
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ 
      message: 'Failed to delete notification',
      error: error.message 
    });
  }
};

// Get unread count only (for header badge)
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    const unreadCount = await Notification.countDocuments({ 
      user: userId, 
      read: false 
    });
    
    res.json({ unreadCount });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ 
      message: 'Failed to fetch unread count',
      error: error.message 
    });
  }
}; 