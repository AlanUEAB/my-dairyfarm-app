import React, { useEffect, useState } from 'react';
import api from '../api';
import { onNotification, connectNotifications, disconnectNotifications } from '../utils/notificationService';

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    let mounted = true;
    const user = JSON.parse(sessionStorage.getItem('user') || '{}');
    
    if (user._id) {
      // Load initial notifications
      (async () => {
        try {
          const [notRes, countRes] = await Promise.all([
            api.getNotifications(1, 20),
            api.getUnreadCount()
          ]);
          if (mounted) {
            setNotifications(notRes.data || []);
            setUnreadCount(countRes.data?.unreadCount || 0);
            setLoading(false);
          }
        } catch (err) {
          console.error('Error loading notifications:', err.message);
          if (mounted) setLoading(false);
        }
      })();

      // Connect to WebSocket for real-time notifications
      connectNotifications(user._id);

      // Subscribe to real-time notifications
      const unsubscribe = onNotification((data) => {
        console.log('NotificationCenter received:', data);
        if (data.action === 'notification' && mounted) {
          // Add the new notification to the list
          setNotifications(prev => [data.data, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      });

      return () => {
        mounted = false;
        unsubscribe();
        disconnectNotifications();
      };
    } else {
      setLoading(false);
    }
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.markNotificationAsRead(id);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking as read:', err.message);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteNotification(id);
      const notification = notifications.find(n => n._id === id);
      setNotifications(prev => prev.filter(n => n._id !== id));
      if (!notification?.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error deleting notification:', err.message);
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Notification Bell Button */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        style={{
          position: 'relative',
          padding: '8px 12px',
          backgroundColor: '#f0f0f0',
          border: '1px solid #ddd',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '16px'
        }}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-5px',
              right: '-5px',
              backgroundColor: 'red',
              color: 'white',
              borderRadius: '50%',
              width: '20px',
              height: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 'bold'
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {showPanel && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '8px',
            backgroundColor: 'white',
            border: '1px solid #ddd',
            borderRadius: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            width: '350px',
            maxHeight: '500px',
            overflowY: 'auto',
            zIndex: 1000
          }}
        >
          <div style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px' }}>Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0066cc',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  Mark all as read
                </button>
              )}
            </div>
          </div>

          {loading && notifications.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              <div>Connecting...</div>
              <div style={{ fontSize: '12px', marginTop: '8px', color: '#999' }}>
                (This will only show briefly on first load)
              </div>
            </div>
          ) : notifications.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
              No notifications
            </div>
          ) : (
            <div>
              {notifications.map(notif => (
                <div
                  key={notif._id}
                  style={{
                    padding: '12px',
                    borderBottom: '1px solid #eee',
                    backgroundColor: notif.read ? 'white' : '#f9f9f9',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: notif.read ? 'normal' : 'bold', fontSize: '14px' }}>
                        {notif.title}
                      </div>
                      <div style={{ fontSize: '13px', color: '#666', marginTop: '4px' }}>
                        {notif.message}
                      </div>
                      <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>
                        {new Date(notif.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(notif._id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#999',
                        cursor: 'pointer',
                        fontSize: '16px',
                        marginLeft: '8px'
                      }}
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                  {!notif.read && (
                    <button
                      onClick={() => handleMarkAsRead(notif._id)}
                      style={{
                        marginTop: '8px',
                        padding: '4px 8px',
                        fontSize: '12px',
                        backgroundColor: '#0066cc',
                        color: 'white',
                        border: 'none',
                        borderRadius: '3px',
                        cursor: 'pointer'
                      }}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
