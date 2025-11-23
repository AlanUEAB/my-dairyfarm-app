# Status Tracking Visual Guide

## Status Flow Diagram

```
START
  ↓
┌─────────────────────────────────────────────┐
│          ⏳ PENDING                          │
│  (Farmer submitted suggestion)              │
│  • Farmer can see their message             │
│  • Farmer can reply                         │
│  • Manager/Admin notified                   │
└─────────────────────────────────────────────┘
  ↓
  ├─→ [Manager Reviews]
  │     ↓
  │   ┌─────────────────────────────────────────────┐
  │   │         👀 REVIEWED                         │
  │   │  (Manager has reviewed the suggestion)      │
  │   │  • Manager replied with initial response    │
  │   │  • Farmer notified                          │
  │   │  • Farmer can continue replying             │
  │   └─────────────────────────────────────────────┘
  │     ↓
  │     ├─→ [Manager Forwards to Admin]
  │     │     ↓
  │     │   ┌─────────────────────────────────────────────┐
  │     │   │        ➡️ FORWARDED                         │
  │     │   │  (Sent to admin for further action)        │
  │     │   │  • Admin can now see the suggestion        │
  │     │   │  • Farmer notified                         │
  │     │   │  • Can still reply                         │
  │     │   └─────────────────────────────────────────────┘
  │     │     ↓
  │     │     ├─→ [Admin/Manager Resolves]
  │     │     │     ↓
  │     │     │   ┌──────────────────────────────────────┐
  │     │     │   │      ✅ RESOLVED                    │
  │     │     │   │  (Issue has been fixed/addressed)  │
  │     │     │   │  • Farmer notified                 │
  │     │     │   │  • Reply button disabled           │
  │     │     │   │  • Can view conversation history   │
  │     │     │   └──────────────────────────────────────┘
  │     │     │
  │     │     └─→ [Admin/Manager Dismisses]
  │     │           ↓
  │     │         ┌────────────────────────────────────┐
  │     │         │   🚫 DISMISSED                   │
  │     │         │  (Not actionable/duplicate)      │
  │     │         │  • Farmer notified               │
  │     │         │  • Reply button disabled         │
  │     │         └────────────────────────────────────┘
  │     │
  │     └─→ [Manager Resolves Directly]
  │           ↓ (skipping "Forwarded")
  │         [✅ RESOLVED]
  │
  └─→ [Manager Dismisses from Reviewed]
        ↓ (skips to dismissed)
      [🚫 DISMISSED]

END
```

## Color Reference

| Status | Color | Hex Code | Emoji | Use Case |
|--------|-------|----------|-------|----------|
| Pending | Orange | #FFA500 | ⏳ | Awaiting manager action |
| Reviewed | Blue | #4169E1 | 👀 | Manager has responded |
| Forwarded | Red | #FF6347 | ➡️ | Escalated to admin |
| Resolved | Green | #228B22 | ✅ | Issue completed |
| Dismissed | Gray | #808080 | 🚫 | Not actionable |

## UI Elements Reference

### Status Badge
```
┌──────────────────────────┐
│ ⏳ Pending               │  Status with emoji in colored badge
└──────────────────────────┘
```

### Suggestion Card Layout
```
┌─── Left Border (status color) ─┐
│                                 │
│ Subject Title        ⚠️ Complaint │ Header
│ Date & Time                     │
│ [Status Badge]                  │ Status
│                                 │
│ ┌─────────────────────────────┐ │
│ │ Message content here...     │ │ Message
│ └─────────────────────────────┘ │
│                                 │
│ ➡️ Forwarded: Oct 15, 2:30 PM   │ (if applicable)
│                                 │
│ 💬 Conversation (3 messages)    │ Conversation
│ ├─ You (blue) — Time            │
│ │  "Your message..."            │
│ ├─ Manager (orange) — Time      │
│ │  "Response..."                │
│ └─ You (blue) — Time            │
│    "Your reply..."              │
│                                 │
│ [💬 Reply to This] or disabled  │ Reply section
│                                 │
└─────────────────────────────────┘
```

## Filter View Examples

### All Suggestions (5 total)
```
⏳ Pending (2)
👀 Reviewed (1)
➡️ Forwarded (1)
✅ Resolved (1)
🚫 Dismissed (0)
```

### Pending Filter
```
Shows only 2 pending suggestions
✅ Pending First (1)
✅ Newest First (2)
✅ Oldest First (2)
```

### Reviewed Filter
```
Shows only 1 reviewed suggestion
Only newer options applied to this subset
```

## Farmer Workflow

### 1. Create Suggestion
```
Farmer fills form:
- Subject (text)
- Type (Suggestion/Complaint)
- Message (text)

↓ Submitted

Status: ⏳ Pending
Farmer sees orange badge
```

### 2. Wait for Review
```
Auto-refresh every 10 seconds
Page shows: "Still ⏳ Pending"

Meanwhile:
- Manager sees suggestion
- Manager can reply
- Notification to farmer when replied
```

### 3. Receive Reply
```
Status changes: ⏳ Pending → 👀 Reviewed
Manager's message appears in conversation
Blue border shows it's farmer message
Orange border shows manager response
```

### 4. Continue Conversation
```
Farmer clicks: [💬 Reply to This]
Farmer types response
Farmer clicks: [✉️ Send Reply]
Message added to conversation thread
```

### 5. Resolution
```
Manager marks as ✅ Resolved

Farmer sees:
- Status badge now green: ✅ Resolved
- Reply button disabled
- Can still view full conversation
- Message: "Case closed" notification
```

## Sorting Examples

### Default: Newest First
```
1. Suggestion C (created today)
2. Suggestion A (created yesterday)
3. Suggestion B (created last week)
```

### Oldest First
```
1. Suggestion B (created last week)
2. Suggestion A (created yesterday)
3. Suggestion C (created today)
```

### Pending First
```
Priority order: pending → reviewed → forwarded → resolved → dismissed

1. ⏳ Pending A
2. ⏳ Pending C
3. 👀 Reviewed B
4. ➡️ Forwarded D
5. ✅ Resolved A
```

## Message Colors in Conversation

### Farmer Message (Blue)
```
┌──────────────────────────────────┐
│ 👤 You — 2025-11-15 10:30       │ Blue text
│ My question or comment here      │ Blue left border
└──────────────────────────────────┘
```

### Manager/Admin Message (Orange)
```
┌──────────────────────────────────┐
│ 👨‍💼 manager — 2025-11-15 10:35  │ Orange text
│ Our response here...             │ Orange left border
└──────────────────────────────────┘
```

## Control Panel Layout

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│ Filter by Status: [All ▼]  Sort by: [Newest ▼]  (5)   │
│                                                         │
│ ├─ Filter dropdown                                    │
│ │  - All Suggestions                                │
│ │  - ⏳ Pending                                      │
│ │  - 👀 Reviewed                                    │
│ │  - ➡️ Forwarded                                   │
│ │  - ✅ Resolved                                    │
│ │  - 🚫 Dismissed                                   │
│ │                                                   │
│ └─ Sort dropdown                                    │
│    - Newest First                                  │
│    - Oldest First                                  │
│    - Pending First                                 │
│                                                      │
│ Count shows filtered results                         │
│                                                      │
└─────────────────────────────────────────────────────────┘
```

## Empty States

### No Suggestions at All
```
┌──────────────────────────────────┐
│                                  │
│   No suggestions found           │
│                                  │
│   (Gray box, centered text)      │
│                                  │
└──────────────────────────────────┘
```

### No Suggestions Match Filter
```
┌──────────────────────────────────┐
│                                  │
│ No suggestions match the         │
│ selected filter                  │
│                                  │
│ (Try different filter)           │
│                                  │
└──────────────────────────────────┘
```

## Responsive Design Notes

- Controls stack vertically on mobile
- Suggestion cards responsive width
- Conversation thread readable on all sizes
- Buttons remain accessible on touch devices
