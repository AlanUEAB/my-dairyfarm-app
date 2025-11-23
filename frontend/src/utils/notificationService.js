/**
 * WebSocket Notification Service for Real-time Notifications
 */

let ws = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_INTERVAL = 3000; // 3 seconds
let listeners = [];

/**
 * Connect to WebSocket and register user
 */
export function connectNotifications(userId) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    console.log('Already connected to notifications');
    return;
  }

  try {
    // Construct WebSocket URL properly
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host; // Use current window location
    const wsUrl = `${protocol}//${host}/ws`;
    
    console.log('Connecting to WebSocket:', wsUrl);

    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('WebSocket connected, registering user:', userId);
      reconnectAttempts = 0;
      
      // Register user for notifications
      ws.send(JSON.stringify({ action: 'register', userId }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);
        
        // Notify all listeners
        listeners.forEach(callback => {
          try {
            callback(data);
          } catch (err) {
            console.error('Error in notification listener:', err.message);
          }
        });
      } catch (err) {
        console.error('Error parsing WebSocket message:', err.message);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
      ws = null;
      attemptReconnect(userId);
    };
  } catch (err) {
    console.error('Error connecting WebSocket:', err);
    ws = null;
    attemptReconnect(userId);
  }
}

/**
 * Attempt to reconnect to WebSocket
 */
function attemptReconnect(userId) {
  if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
    reconnectAttempts++;
    console.log(`Attempting to reconnect (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
    setTimeout(() => connectNotifications(userId), RECONNECT_INTERVAL);
  } else {
    console.error('Max reconnection attempts reached');
  }
}

/**
 * Disconnect WebSocket
 */
export function disconnectNotifications() {
  if (ws) {
    ws.close();
    ws = null;
  }
  listeners = [];
}

/**
 * Subscribe to notifications
 */
export function onNotification(callback) {
  listeners.push(callback);
  
  // Return unsubscribe function
  return () => {
    listeners = listeners.filter(l => l !== callback);
  };
}

export default {
  connectNotifications,
  disconnectNotifications,
  onNotification
};
