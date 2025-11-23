# Suggestion/Complaint Flow Test Checklist

**Date:** November 16, 2025  
**Purpose:** Verify all suggestion/complaint routing and messaging flows between farmer, manager, and admin roles.

---

## Pre-Test Setup

1. **Start Backend:**
   ```powershell
   cd 'c:\Users\ADMIN\PROJECT\milk-recording-management\backend'
   node server.js
   ```

2. **Start Frontend:**
   ```powershell
   cd 'c:\Users\ADMIN\PROJECT\milk-recording-management\frontend'
   npm start
   ```

3. **Test Users Needed:**
   - 1 Farmer (registered with a shop)
   - 1 Manager (assigned to the same shop)
   - 1 Admin (system admin)

---

## Test Flows

### **FLOW 1: Farmer → Manager (No Escalation)**

**Scenario:** Farmer creates a suggestion/complaint without sending to admin.

**Steps:**
1. Login as Farmer
2. Go to Dashboard → "Submit Complaint / Suggestion" button
3. Fill form:
   - Type: `Complaint`
   - Subject: `Payment delayed - FLOW1`
   - Message: `Manager should see this`
   - **"Send to admin" checkbox: UNCHECKED**
4. Click Send

**Expected Results:**
- ✅ Farmer sees suggestion in "My Complaints" page
- ✅ Suggestion status: `⏳ Pending` (or equivalent)
- ✅ Status text reads: **"Waiting for manager reply"** (NOT admin)
- ✅ Manager can see it in their suggestions list
- ✅ Admin should NOT see it (admin view defaults to escalated only)
- ✅ Farmer can reply to the suggestion

**Verification in DB (optional):**
```
Suggestion:
  - farmerId: <farmer_id>
  - shopId: <shop_id>
  - escalated: false
  - forwardedAt: null
```

---

### **FLOW 2: Farmer → Admin (Direct Escalation)**

**Scenario:** Farmer creates a suggestion and sends directly to admin.

**Steps:**
1. Login as Farmer
2. Go to Dashboard → "Submit Complaint / Suggestion" button
3. Fill form:
   - Type: `Suggestion`
   - Subject: `Feature request - FLOW2`
   - Message: `This should go to admin`
   - **"Send to admin" checkbox: CHECKED**
4. Click Send

**Expected Results:**
- ✅ Farmer sees suggestion in "My Complaints" page
- ✅ Suggestion status: shows as escalated or status `Forwarded`
- ✅ Status text reads: **"Waiting for admin reply"** (NOT manager)
- ✅ Manager can see it in their suggestions list BUT with escalation indicator
- ✅ Admin can see it (matches `escalated: true` filter)
- ✅ Farmer can reply

**Verification in DB (optional):**
```
Suggestion:
  - farmerId: <farmer_id>
  - escalated: true
  - forwardedAt: <timestamp>
```

---

### **FLOW 3: Manager → Farmer (Response to Non-Escalated)**

**Scenario:** Manager responds to a farmer's suggestion (FLOW 1) that was NOT escalated to admin.

**Steps:**
1. Login as Manager
2. Go to Suggestions & Complaints (admin page)
3. Find the suggestion from FLOW1 ("Payment delayed - FLOW1")
4. Click "Respond"
5. Enter message: `Manager resolved the payment issue`
6. Click button to send

**Expected Results:**
- ✅ Farmer can see the response in their "My Complaints" page (expanded view)
- ✅ Farmer sees manager's message in the conversation/status
- ✅ Status updates to `👀 Reviewed` (or shows manager saw it)
- ✅ Status text now reads: **"Seen by manager"** (NOT admin)
- ✅ "Escalate to Admin" button is still available (for manager)
- ✅ No "Escalate to Admin" button appears on admin side (if admin views it)

---

### **FLOW 4: Manager → Admin (Escalation)**

**Scenario:** Manager escalates a suggestion to admin (takes FLOW 1 or FLOW 3 and escalates).

**Steps:**
1. Login as Manager
2. Go to Suggestions & Complaints
3. Find suggestion from FLOW 1 or FLOW 3
4. Click "Escalate to Admin" button
5. A modal appears asking to confirm
6. Click "Escalate" button in modal

**Expected Results:**
- ✅ Suggestion status becomes `➡️ Forwarded` or equivalent
- ✅ Farmer sees the escalation indicator on their "My Complaints" page
- ✅ Farmer's status text reads: **"Forwarded to admin"**
- ✅ Admin can now see it (matches `escalated: true` filter)
- ✅ Admin does NOT see an "Escalate to Admin" button for this item (no further escalation)
- ✅ Manager can still see the suggestion in their list
- ✅ Farmer can still reply

---

### **FLOW 5: Admin → Farmer (Response to Escalated)**

**Scenario:** Admin responds to an escalated suggestion.

**Steps:**
1. Login as Admin
2. Go to Suggestions & Complaints (admin page shows only escalated by default)
3. Find an escalated suggestion (from FLOW 2, FLOW 4, or other escalations)
4. Click "Respond"
5. Enter message: `Admin has reviewed and will escalate to corporate`
6. Submit

**Expected Results:**
- ✅ Farmer can see admin's response in their "My Complaints" page
- ✅ Farmer's status text reads: **"Seen by admin"** (NOT manager, since escalated)
- ✅ Status shows `👀 Reviewed` or equivalent
- ✅ "Respond" button is still available for farmer to reply further
- ✅ Manager does NOT see this admin-to-farmer message (manager sees only their shop's suggestions by default)
- ✅ Admin does NOT see an "Escalate to Admin" button (for admin-created items)

---

### **FLOW 6: Admin Creates Suggestion → Manager**

**Scenario:** Admin creates a new suggestion/complaint (not a response to existing one).

**Steps:**
1. Login as Admin
2. Go to Suggestions & Complaints (admin page)
3. Fill "Create new suggestion/complaint" form:
   - Type: `Suggestion`
   - Subject: `Admin policy feedback - FLOW6`
   - Message: `Managers should review this`
   - **Checkbox label should read: "Send to manager"** (NOT "Send to admin")
   - Leave checkbox UNCHECKED
4. Click Send

**Expected Results:**
- ✅ Suggestion is created with `escalated: false` (even if admin checked "Send to manager", it should be ignored)
- ✅ Manager can see it in their suggestions list
- ✅ Farmer does NOT see it (it has no farmerId or is not their complaint)
- ✅ Admin does NOT see it by default (admin view filters for `escalated: true` by default)
- ✅ "Respond" and "Escalate to Admin" buttons should NOT appear for admin when viewing their own created items
- ✅ Status text, if shown, should be manager-oriented

---

### **FLOW 7: Manager Updates Status to "Resolved"**

**Scenario:** Manager marks a suggestion as resolved.

**Steps:**
1. Login as Manager
2. Find any unresolved suggestion in their list
3. (Note: There may not be a direct "Mark as Resolved" button; manager may use "Respond" to mark it)
4. Look for a "Mark as Resolved" or similar control, or submit a response message with status change
5. If no direct control, skip this test; if available, mark as resolved

**Expected Results:**
- ✅ Suggestion status becomes `✅ Resolved`
- ✅ Farmer can see status changed to "Resolved" in their "My Complaints"
- ✅ Admin should NOT see resolved items by default (even if escalated)
- ✅ "Reply" button should be disabled for farmer (no further replies on resolved items)

---

### **FLOW 8: Farmer Deletes Own Suggestion**

**Scenario:** Farmer deletes a suggestion they created.

**Steps:**
1. Login as Farmer
2. Go to "My Complaints" page
3. Expand any suggestion
4. Click "🗑 Delete" button
5. A modal appears asking to confirm: "Are you sure you want to delete this complaint/suggestion? This action cannot be undone."
6. Click "Delete" button in modal

**Expected Results:**
- ✅ Suggestion is deleted from database
- ✅ Farmer no longer sees it in their list
- ✅ Manager no longer sees it (if not already resolved)
- ✅ No error is thrown

---

### **FLOW 9: Admin Deletes Any Suggestion**

**Scenario:** Admin can delete any suggestion (access control test).

**Steps:**
1. Login as Admin
2. Go to Suggestions & Complaints
3. If any suggestion is visible (escalated ones), expand it
4. Look for "🗑 Delete" button (may not be visible in current UI; if not, skip or note as limitation)
5. If button exists, click it and confirm deletion

**Expected Results:**
- ✅ Suggestion is hard-deleted or soft-deleted (marked as deleted)
- ✅ Admin can no longer see it
- ✅ Farmer/Manager no longer see it

---

### **FLOW 10: Verify Admin Default Filter (Escalated Only)**

**Scenario:** Ensure admins only see escalated items by default, not all items.

**Steps:**
1. Login as Manager
2. Create a suggestion WITHOUT escalating it (similar to FLOW 1)
3. Also escalate another suggestion (FLOW 4)
4. Logout

**Then:**
1. Login as Admin
2. Go to Suggestions & Complaints
3. Count the items visible

**Expected Results:**
- ✅ Admin should see ONLY escalated items (from FLOW 4 and others)
- ✅ Admin should NOT see the non-escalated item from step 2 (FLOW 1 equivalent)
- ✅ If there is a query parameter like `?all=true` in the URL, admins can override to see all items
- ✅ Escalated count < Total count (verify filtering is working)

---

## Test Data Quick Reference

| Role | Action | Escalated | Visible To Manager | Visible To Admin | Status Text |
|------|--------|-----------|---------------------|-----------------|-------------|
| Farmer | Create, no "send to admin" | false | ✅ | ❌ (default) | "Waiting for manager reply" |
| Farmer | Create, "send to admin" checked | true | ✅ | ✅ | "Waiting for admin reply" |
| Manager | Respond to farmer suggestion | (no change) | ✅ | varies | "Seen by manager" or "Seen by admin" |
| Manager | Escalate to admin | true (set) | ✅ | ✅ | "Forwarded to admin" |
| Admin | Create suggestion | false | ✅ | ❌ (default) | "Waiting for manager reply" |
| Admin | Respond to escalated | (no change) | ❌ (filtered out) | ✅ | "Seen by admin" |

---

## Known Issues / Notes

- [ ] Admin currently sees "Escalate to Admin" button hidden (by design—no escalation from admin)
- [ ] Prompt() and alert() calls still exist in some places (consider replacing with in-page feedback)
- [ ] Status update controls may be limited; managers respond via "Respond" button, not direct status changes
- [ ] Conversation thread is hidden on farmer side (only status summary shown)
- [ ] Delete button only visible to farmers (admins may not have visible delete in current UI)

---

## Sign-Off

**Test Date:** ___________  
**Tester Name:** ___________  
**Results:** ___________

- [ ] All flows passed
- [ ] Some flows failed (note details below)
- [ ] Needs further investigation

**Failed Tests / Issues:**
```
(Note issues here)
```

---
