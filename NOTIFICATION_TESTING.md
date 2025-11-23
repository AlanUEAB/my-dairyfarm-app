# Quick Testing Guide - Notification System

## Pre-Test Checklist

✅ Backend is running: `npm start` (from `/backend`)  
✅ Frontend is running: `npm start` (from `/frontend`)  
✅ Browser DevTools Console is open  
✅ Backend terminal is visible to see logs  

## Step-by-Step Test

### Step 1: Farmer Login
1. Open browser tab 1
2. Go to `http://localhost:3000/login`
3. Login as a farmer user
4. Go to **My Suggestions & Complaints** page
5. **Verify**: See the bell icon (🔔) in header with no unread badge

**Backend Console Check:**
```
WebSocket connection attempt from client
Registering user [FARMER_ID] for notifications
User [FARMER_ID] registered successfully
```

**Frontend Console Check:**
```
Connecting to WebSocket: ws://localhost:5011/ws
WebSocket connected, registering user: [FARMER_ID]
WebSocket message received: {action: "register", userId: "[FARMER_ID]"}
NotificationCenter received: {action: "registered", message: "Connected as user..."}
```

### Step 2: Manager/Admin Login (Second Tab)
1. Open browser tab 2
2. Go to `http://localhost:3000/login`
3. Login as a manager or admin user
4. Go to **Suggestions Management** page
5. Find a suggestion from the farmer (from step 1)
6. Click on the suggestion to open details

### Step 3: Manager Replies
1. Add a reply message in the suggestion detail page
2. Change status (e.g., from "pending" to "reviewed")
3. Click **Save** or **Send Reply**

**Backend Console Should Show:**
```
Notification created for user [FARMER_ID]: {
  id: ObjectId,
  type: 'suggestion_reply',
  title: 'New reply from manager'
}
Broadcasting notification to 1 connection(s) for user [FARMER_ID]
Notification sent via WebSocket
```

### Step 4: Verify Notification on Farmer Tab
1. Switch back to tab 1 (Farmer)
2. **Verify Bell Icon**: Should show red badge with "1"
3. **Verify No Loading**: Loading message should not appear
4. **Click Bell Icon**: Dropdown should show the notification

**Frontend Console Should Show:**
```
NotificationCenter received: {action: "notification", data: {
  _id: ObjectId,
  type: 'suggestion_reply',
  title: 'New reply from manager',
  message: '...',
  relatedId: ObjectId,
  relatedType: 'suggestion',
  read: false,
  createdAt: ISODate
}}
```

### Step 5: Notification Panel Actions
1. In the notification dropdown:
   - ✅ Verify notification title and message display
   - ✅ Verify timestamp shows correct date/time
   - Click **Mark as read** button
   - Verify badge count decreases to 0
   - Verify notification background changes from gray to white

2. In the notification dropdown:
   - Click **Delete** button (X icon)
   - Verify notification disappears from list

### Step 6: Refresh Suggestions Page
1. Click on **My Suggestions & Complaints** link
2. **Verify**: The reply from manager appears in the conversation thread
3. **Verify**: Notification marked as read and shows in the conversation

## Common Issues & Solutions

### Issue: Bell Icon Shows "Loading..." Perpetually
**Solution:**
1. Open DevTools Console
2. Check for WebSocket connection errors
3. Verify backend is running on port 5011
4. Refresh the page

### Issue: No Unread Badge When Manager Replies
**Solution:**
1. Verify manager is replying (adding message, not just viewing)
2. Check backend console for "Broadcasting notification" log
3. Check frontend console for WebSocket message
4. Ensure farmer is logged in (check sessionStorage)

### Issue: Notification Appears on Suggestion Page but Not in Header
**Solution:**
1. Check if NotificationCenter component is properly imported in header
2. Verify WebSocket connection established (check console logs)
3. Try clicking the bell icon - notification should be there even if not visible in badge

### Issue: "WebSocket Connected" But No Messages Appear
**Solution:**
1. Check if user registration message was sent: `action: 'register', userId`
2. Verify backend received it: "User {ID} registered successfully" in console
3. If not, WebSocket connection issue - check firewall/proxy

## Success Checklist

✅ Bell icon shows in header  
✅ No "Loading..." state  
✅ Unread badge appears when manager replies  
✅ Notification dropdown shows all notifications  
✅ Can mark notifications as read  
✅ Can delete notifications  
✅ Notifications persist after page refresh  
✅ Offline notifications appear when logging back in  

## Advanced Debugging

### Enable Detailed Logging
Edit `NotificationCenter.js` and add:
```javascript
useEffect(() => {
  console.log('[NotificationCenter] Mounted');
  console.log('[NotificationCenter] User:', user);
  return () => console.log('[NotificationCenter] Unmounted');
}, []);
```

### Check WebSocket State
In browser console:
```javascript
// These don't exist but show what you could check
console.log('Unread count state:', unreadCount);
console.log('Loading state:', loading);
console.log('Notifications:', notifications);
```

### Monitor Network Traffic
1. DevTools → Network
2. Filter by "WS" (WebSocket)
3. Click on connection to see messages sent/received
4. Expand "Messages" tab to see real-time communication

## Expected Behavior Timeline

```
T+0s: Farmer loads page
      → WebSocket connects
      → User registers
      → Notifications fetched from DB
      → Loading state = false

T+5s: Manager replies to suggestion
      → Notification created in DB
      → Sent via WebSocket to farmer
      → Farmer receives in real-time

T+6s: Farmer sees notification
      → Badge appears on bell icon
      → Can click to view details
      → Can mark as read/delete
```

## Contact Support

If issues persist:
1. Check backend logs for WebSocket errors
2. Check frontend console for connection errors
3. Verify ports: Frontend 3000, Backend 5011
4. Verify no firewall blocking WebSocket
