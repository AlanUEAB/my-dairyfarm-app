const Notification = require('../models/notification');

// GET /api/notifications - get unread notifications for the current user
async function getNotifications(req, res) {
  try {
    const user = req.user;
    const limit = parseInt(req.query.limit || 50, 10);
    const page = parseInt(req.query.page || 1, 10);
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      Notification.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ userId: user._id })
    ]);

    return res.json({ success: true, data: notifications, meta: { total, page, limit } });
  } catch (err) {
    console.error('getNotifications error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/notifications/unread - get count of unread notifications
async function getUnreadCount(req, res) {
  try {
    const user = req.user;
    const count = await Notification.countDocuments({ userId: user._id, read: false });
    return res.json({ success: true, data: { unreadCount: count } });
  } catch (err) {
    console.error('getUnreadCount error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/notifications/:id/read - mark a notification as read
async function markAsRead(req, res) {
  try {
    const user = req.user;
    const notificationId = req.params.id;
    
    const notification = await Notification.findById(notificationId);
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    
    if (notification.userId.toString() !== user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    notification.read = true;
    await notification.save();
    
    return res.json({ success: true, data: notification });
  } catch (err) {
    console.error('markAsRead error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/notifications/mark-all-read - mark all notifications as read
async function markAllAsRead(req, res) {
  try {
    const user = req.user;
    await Notification.updateMany({ userId: user._id }, { read: true });
    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    console.error('markAllAsRead error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// DELETE /api/notifications/:id - delete a notification
async function deleteNotification(req, res) {
  try {
    const user = req.user;
    const notificationId = req.params.id;
    
    const notification = await Notification.findById(notificationId);
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    
    if (notification.userId.toString() !== user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await Notification.deleteOne({ _id: notificationId });
    return res.json({ success: true, message: 'Notification deleted' });
  } catch (err) {
    console.error('deleteNotification error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification
};
