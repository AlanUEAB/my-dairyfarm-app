# Farmer Notification System - Implementation Guide

## Overview
A complete real-time notification system has been implemented to notify farmers when managers/admins reply to their suggestions or complaints.

## How It Works

### 1. **Real-Time WebSocket Connection**
   - When a farmer logs in, a WebSocket connection is established automatically
   - The connection persists as long as the farmer is logged in
   - Automatic reconnection happens if the connection is lost

### 2. **Notification Triggers**
   When a **manager or admin replies** to a farmer's suggestion:
   - A notification is created in the database
   - If the farmer is online (WebSocket connected), they receive it in **real-time** (instant)
   - If the farmer is offline, the notification is stored and shown when they log back in

### 3. **Notification Center (UI)**
   - A bell icon (🔔) appears in the header
   - Shows a red badge with the count of unread notifications
   - Clicking the bell opens a dropdown panel with all notifications
   - Farmers can:
     - View notification details
     - Mark individual notifications as read
     - Mark all as read with one click
     - Delete notifications

## System Architecture

### Backend Components

#### 1. **Notification Model** (`backend/models/notification.js`)
   - Stores notifications in database
   - Fields: userId, type, title, message, relatedId, relatedType, read status, timestamp
   - Indexed for efficient queries

#### 2. **Notification Service** (`backend/utils/notificationService.js`)
   - Manages WebSocket connections (in-memory user registry)
   - `registerUserConnection()` - Register a WebSocket when user connects
   - `unregisterUserConnection()` - Unregister when user disconnects
   - `sendNotification()` - Save to DB + send real-time if user is connected
   - `notifySuggestionReply()` - Specific handler for suggestion replies
   - `notifySuggestionResolved()` - Specific handler for resolved suggestions

#### 3. **Notification Controller** (`backend/controllers/notificationController.js`)
   - `GET /api/notifications` - Fetch all notifications for user
   - `GET /api/notifications/unread/count` - Get unread notification count
   - `PUT /api/notifications/:id/read` - Mark as read
   - `PUT /api/notifications/mark-all/read` - Mark all as read
   - `DELETE /api/notifications/:id` - Delete notification

#### 4. **Notification Routes** (`backend/routes/notificationroutes.js`)
   - All routes require authentication
   - Full CRUD operations for notifications

#### 5. **Updated Suggestion Controller**
   - Now triggers notifications when:
     - A manager/admin adds a reply message: `notifySuggestionReply()`
     - A suggestion is marked as resolved: `notifySuggestionResolved()`

#### 6. **Updated WebSocket Endpoint** (`backend/server.js`)
   - Handles user registration: `{ action: 'register', userId }`
   - Manages WebSocket lifecycle (connect, disconnect, error)
   - Broadcasts notifications to connected users

### Frontend Components

#### 1. **Notification Service** (`frontend/src/utils/notificationService.js`)
   - `connectNotifications(userId)` - Establish WebSocket and register user
   - `disconnectNotifications()` - Close WebSocket
   - `onNotification(callback)` - Subscribe to real-time notifications
   - Auto-reconnect logic with exponential backoff

#### 2. **Notification Center Component** (`frontend/src/components/NotificationCenter.js`)
   - Bell icon in header with unread badge
   - Dropdown notification panel
   - Displays notifications with title, message, timestamp
   - Actions: Mark as read, Delete
   - Listens for real-time notifications via WebSocket

#### 3. **API Methods** (`frontend/src/api.js`)
   - `getNotifications()` - Fetch notifications
   - `getUnreadCount()` - Get unread count
   - `markNotificationAsRead()` - Mark single as read
   - `markAllNotificationsAsRead()` - Mark all as read
   - `deleteNotification()` - Delete notification

#### 4. **Header Update**
   - NotificationCenter component integrated into header
   - Shows next to logout button
   - Always visible for authenticated users

#### 5. **MySuggestions Page Auto-Refresh**
   - Refreshes every 10 seconds to show new messages
   - Also refreshes when a farmer sends a reply

## User Flow

### For Farmers:
1. **Login** → WebSocket connects automatically
2. **See Suggestions** → Click "My Suggestions & Complaints"
3. **Receive Reply** → 
   - Real-time notification appears (if online)
   - Bell icon shows unread badge
   - Page auto-refreshes every 10 seconds
   - Can click bell to view all notifications
4. **View Conversation** → See reply in the suggestion thread
5. **Reply Back** → Click "Reply" button, type message, send

### For Managers/Admins:
1. **View Suggestions** → Go to suggestions management
2. **Reply to Suggestion** → 
   - Add a message and/or change status
   - Save changes
3. **Farmer Notified** → Automatically sent notification to farmer

## Database Schema

### Notification Collection
```
{
  _id: ObjectId,
  userId: ObjectId (ref to User),
  type: 'suggestion_reply' | 'suggestion_resolved' | 'payment_update' | 'system',
  title: String,
  message: String,
  relatedId: ObjectId (ref to Suggestion/Payment),
  relatedType: 'suggestion' | 'payment' | 'farmer' | 'other',
  read: Boolean (default: false),
  createdAt: Date
}
```

## Key Features

✅ **Real-Time Notifications** - Instant delivery via WebSocket  
✅ **Persistent Storage** - Notifications saved in database  
✅ **Offline Support** - Notifications show when user logs back in  
✅ **Auto-Reconnect** - Handles connection losses automatically  
✅ **Unread Badge** - Shows count of unread notifications  
✅ **Mark as Read** - Track read/unread status  
✅ **Delete Notifications** - Remove old notifications  
✅ **Auto-Refresh** - MySuggestions page updates every 10 seconds  
✅ **Scalable** - Uses in-memory user registry for efficiency  

## Testing

1. **Open two browsers/tabs**:
   - Tab 1: Farmer logged in
   - Tab 2: Manager/Admin logged in

2. **Manager sends reply**:
   - Manager opens suggestion
   - Adds a message and/or changes status
   - Clicks Save

3. **Farmer sees notification**:
   - Real-time badge appears on bell icon
   - Can click bell to view notification
   - MySuggestions page auto-refreshes to show reply

## Future Enhancements

- Email notifications (send email when suggestion is replied to)
- Push notifications (mobile app support)
- Notification preferences (let users choose which notifications to receive)
- Sound alerts for new notifications
- Notification grouping by type
- Dismissible toast notifications on top of screen
