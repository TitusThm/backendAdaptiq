import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification as deleteNotificationService,
  getUnreadNotificationCount
} from "../services/inAppNotificationService.js";

// Get user's notifications (with pagination)
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { page = 1, limit = 20 } = req.query;
    
    const result = await getUserNotifications(userId, { page, limit });
    
    res.json(result);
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
    
    const notification = await markNotificationAsRead(id, userId);
    
    res.json({ message: 'Notification marked as read', notification });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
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
    
    const result = await markAllNotificationsAsRead(userId);
    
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
    
    await deleteNotificationService(id, userId);
    
    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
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
    
    const unreadCount = await getUnreadNotificationCount(userId);
    
    res.json({ unreadCount });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ 
      message: 'Failed to fetch unread count',
      error: error.message 
    });
  }
}; 