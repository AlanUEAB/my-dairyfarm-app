const Notification = require('../models/notification');

// In-memory store for WebSocket connections: { userId: Set of ws connections }
const connectedUsers = new Map();

/**
 * Register a WebSocket connection for a user
 */
function registerUserConnection(userId, ws) {
  if (!connectedUsers.has(userId)) {
    connectedUsers.set(userId, new Set());
  }
  connectedUsers.get(userId).add(ws);
  console.log(`User ${userId} connected. Total connections: ${connectedUsers.get(userId).size}`);
}

/**
 * Unregister a WebSocket connection for a user
 */
function unregisterUserConnection(userId, ws) {
  if (connectedUsers.has(userId)) {
    connectedUsers.get(userId).delete(ws);
    if (connectedUsers.get(userId).size === 0) {
      connectedUsers.delete(userId);
    }
    console.log(`User ${userId} disconnected`);
  }
}

/**
 * Send a notification to a user
 * - Saves to database
 * - Sends real-time via WebSocket if user is connected
 */
async function sendNotification(userId, { type, title, message, relatedId, relatedType }) {
  try {
    // Save to database
    const notification = new Notification({
      userId,
      type,
      title,
      message,
      relatedId,
      relatedType,
      read: false
    });
    await notification.save();
    console.log(`Notification created for user ${userId}:`, {
      id: notification._id,
      type,
      title
    });

    // Send real-time notification if user is connected
    if (connectedUsers.has(userId)) {
      const connections = connectedUsers.get(userId);
      const payload = JSON.stringify({
        action: 'notification',
        data: {
          _id: notification._id,
          type,
          title,
          message,
          relatedId,
          relatedType,
          read: false,
          createdAt: notification.createdAt
        }
      });

      console.log(`Broadcasting notification to ${connections.size} connection(s) for user ${userId}`);
      
      connections.forEach(ws => {
        try {
          ws.send(payload);
          console.log('Notification sent via WebSocket');
        } catch (err) {
          console.error('Error sending WebSocket notification:', err.message);
        }
      });
    } else {
      console.log(`User ${userId} is not connected. Notification will be shown when they log in.`);
    }

    return notification;
  } catch (err) {
    console.error('Error in sendNotification:', err.message);
  }
}

/**
 * Send a suggestion reply notification to the farmer
 */
async function notifySuggestionReply(farmerId, suggestionId, responderName, responderRole) {
  await sendNotification(farmerId, {
    type: 'suggestion_reply',
    title: `New reply from ${responderRole}`,
    message: `${responderName} replied to your suggestion/complaint`,
    relatedId: suggestionId,
    relatedType: 'suggestion'
  });
}

/**
 * Send a suggestion resolved notification
 */
async function notifySuggestionResolved(farmerId, suggestionId, resolvedBy) {
  await sendNotification(farmerId, {
    type: 'suggestion_resolved',
    title: 'Your suggestion has been resolved',
    message: `Your suggestion/complaint has been marked as resolved`,
    relatedId: suggestionId,
    relatedType: 'suggestion'
  });
}

module.exports = {
  registerUserConnection,
  unregisterUserConnection,
  sendNotification,
  notifySuggestionReply,
  notifySuggestionResolved
};
