import express from 'express';
import { verifyToken } from '../middleware/verifyToken.js';
import { 
  getNotifications, 
  markAsRead, 
  markAllAsRead, 
  deleteNotification, 
  getUnreadCount 
} from '../controllers/notificationController.js';

const router = express.Router();

// All notification routes require authentication
router.use(verifyToken);

// GET /api/notifications - Get user's notifications (with pagination)
// Query params: page, limit
router.get('/', getNotifications);

// GET /api/notifications/unread-count - Get unread count only (for header badge)
router.get('/unread-count', getUnreadCount);

// PUT /api/notifications/:id/read - Mark single notification as read
router.put('/:id/read', markAsRead);

// PUT /api/notifications/mark-all-read - Mark all notifications as read
router.put('/mark-all-read', markAllAsRead);

// DELETE /api/notifications/:id - Delete a notification
router.delete('/:id', deleteNotification);

export default router; 