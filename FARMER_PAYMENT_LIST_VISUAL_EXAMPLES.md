# Farmer Payment List - Visual Examples

## Complete Page Layout

```
╔════════════════════════════════════════════════════════════════════════════╗
║                            PAYMENTS MANAGEMENT                             ║
╠════════════════════════════════════════════════════════════════════════════╣
║                                                                             ║
║  Manager Aggregate Summary Cards                                           ║
║  ┌─────────────────┬──────────────────┬──────────────────┬──────────────┐  ║
║  │ Total Due       │ Awaiting Admin   │ Total Paid       │ Farmers Owed │  ║
║  │ (shop)          │ (MPESA/Bank)     │                  │              │  ║
║  ├─────────────────┼──────────────────┼──────────────────┼──────────────┤  ║
║  │ 150,000 KES     │ 50,000 KES       │ 500,000 KES      │ 12           │  ║
║  └─────────────────┴──────────────────┴──────────────────┴──────────────┘  ║
║                                                                             ║
║  [Generate Payment]                                                         ║
║                                                                             ║
║  ╭────────────────────────────────────────────────────────────────────╮   ║
║  │ 🔵 Ready for Payment (2 selected)                                 │   ║
║  │    Total Amount: KES 65,000                                       │   ║
║  ╰────────────────────────────────────────────────────────────────────╯   ║
║                                                                             ║
║  Farmer Payment List                                                       ║
║  ┌──────────────────────────────────────────────────────────────────────┐  ║
║  │ ☑ Farmer Name    │ Amount   │ Method  │ Account  │ Status │ Actions │  ║
║  ├──────────────────────────────────────────────────────────────────────┤  ║
║  │ ☑ John Kipchoge  │ 25,000 │ M-PESA  │ 0712345  │ ⚠️ APPR│ Initiate│  ║
║  │ ☐ Mary Njeri     │ 20,000 │ BANK    │ 4010008  │ ⏳ PEND │ Approve │  ║
║  │ ☐ David Koech    │ 30,000 │ CASH    │ -        │ ✓ APPR │ Confirm │  ║
║  │ ☑ Sarah Kariuki  │ 40,000 │ M-PESA  │ 0723456  │ ⚠️ APPR│ Initiate│  ║
║  │ ☐ James Mutua    │ 15,000 │ BANK    │ 4020016  │ ⏳ PEND │ Approve │  ║
║  │ ☐ Grace Okonkwo  │ 35,000 │ CASH    │ -        │ ✓ CONF │ -       │  ║
║  │ ☐ Peter Mwangi   │ 50,000 │ M-PESA  │ 0734567  │ ⏳ PEND │ Approve │  ║
║  └──────────────────────────────────────────────────────────────────────┘  ║
║                                                                             ║
╚════════════════════════════════════════════════════════════════════════════╝

Legend:
☑ = Checked (Selected)
☐ = Unchecked (Not Selected)
⚠️  = APPROVED Status
⏳ = PENDING Status
✓  = CONFIRMED Status
-  = Not applicable
```

## Individual Row Examples

### Example 1: Pending Payment (Yellow Background)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ ☐ Mary Njeri │ 20,000 KES │ BANK │ 4010008 │ ⏳ PENDING │ [Approve] │
└─────────────────────────────────────────────────────────────────────────┘
     ↑                                                           ↑
  Checkbox                                                 Action Button
  (unchecked)                                              (blue)
```

### Example 2: Approved M-Pesa Payment (Green Background)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ ☑ John Kipchoge │ 25,000 KES │ M-PESA │ 07123456 │ ⚠️ APPROVED │ [Init] │
└─────────────────────────────────────────────────────────────────────────┘
     ↑                                                                    ↑
  Checkbox                                                   Initiate Transfer
  (checked)                                                  (purple button)
```

### Example 3: Approved Cash Payment (Green Background)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ ☐ David Koech │ 30,000 KES │ CASH │ - │ ⚠️ APPROVED │ [Confirm Cash] │
└─────────────────────────────────────────────────────────────────────────┘
                                            ↑                      ↑
                                     Green background      Confirm button
                                   (approved status)         (green)
```

### Example 4: Confirmed Payment (Teal Background)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ ☐ Grace Okonkwo │ 35,000 KES │ CASH │ - │ ✓ CONFIRMED │ -  │
└─────────────────────────────────────────────────────────────────────────┘
                                           ↑
                                   Teal background
                                (completed payment)
```

## Selection Summary Card

### When No Farmers Selected
```
(No card appears)
```

### When 1 Farmer Selected
```
╔════════════════════════════════════════════════════════╗
║ 🔵 Ready for Payment (1 selected)                     ║
║    Total Amount: KES 25,000                           ║
╚════════════════════════════════════════════════════════╝
```

### When 3 Farmers Selected
```
╔════════════════════════════════════════════════════════╗
║ 🔵 Ready for Payment (3 selected)                     ║
║    Total Amount: KES 95,000                           ║
╚════════════════════════════════════════════════════════╝
```

### When 5 Farmers Selected
```
╔════════════════════════════════════════════════════════╗
║ 🔵 Ready for Payment (5 selected)                     ║
║    Total Amount: KES 165,000                          ║
╚════════════════════════════════════════════════════════╝
```

## Column Details

### Column 1: Farmer Name with Checkbox
```
☑ John Kipchoge
│ │└─ Last Name
│ └─ First Name
└─ Checkbox (checked in this case)

☐ Mary Njeri
│└─ Checkbox (unchecked in this case)
```

### Column 2: Total Amount
```
25,000 KES
│     │
│     └─ Currency
└─ Amount with thousands separator
```

### Column 3: Payment Method
```
M-PESA  ← M-Pesa mobile money payment
BANK    ← Bank transfer
CASH    ← Cash payment
```

### Column 4: Account/Phone
```
07123456  ← Phone number for M-Pesa (Kenya format: 07 + 8 digits)
4010008   ← Bank account number (partial display)
-         ← Cash payment (no account needed)
```

### Column 5: Status Badge
```
⏳ PENDING       (Yellow background)
├─ Farmer registered but payment not yet approved by manager

⚠️ APPROVED      (Green background)
├─ Manager approved, awaiting payment transfer

✓ CONFIRMED     (Teal background)
├─ Payment completed successfully

✗ REJECTED      (Red background)
└─ Payment rejected or cancelled
```

### Column 6: Action Buttons
```
[Approve]              (Blue button) - Available for PENDING status
[Confirm Cash]        (Green button) - Available for APPROVED + CASH
[Initiate Transfer]   (Purple button) - Available for APPROVED + M-Pesa/Bank
-                     (No action) - Available for CONFIRMED status
```

## Header Row

```
┌──────────────────────────────────────────────────────────────────────┐
│ ☑ Farmer Name │ Amount   │ Method  │ Account  │ Status │ Actions   │
└──────────────────────────────────────────────────────────────────────┘
  ↑
  Select/Deselect All Checkbox
  (When checked: All farmers selected)
  (When unchecked: No farmers selected)
  (Partially checked: Some farmers selected - shows indeterminate state)
```

## Color Reference

### Row Background Colors
```
Yellow   #fffbeb   ← PENDING (awaiting manager approval)
Green    #f0fdf4   ← APPROVED (awaiting payment)
Teal     #ecfdf5   ← CONFIRMED (payment complete)
Red      #fef2f2   ← REJECTED (payment rejected)
White    #ffffff   ← Neutral/hover state
```

### Text Colors
```
Dark     #111827   ← Farmer names, primary text
Gray     #374151   ← Secondary text, method labels
Light    #6b7280   ← Tertiary text, account numbers
Green    #059669   ← Amounts (bold green)
Blue     #3b82f6   ← Approve button
Purple   #8b5cf6   ← Initiate Transfer button
Teal     #06b6d4   ← Summary card border
```

## Button States

### Approve Button (Blue)
```
┌─────────────────────┐
│     [Approve]       │ ← Normal (clickable)
└─────────────────────┘
       ↓ (Click)
Action: Opens dialog asking for payment method
```

### Confirm Cash Button (Green)
```
┌──────────────────────────┐
│   [Confirm Cash]         │ ← Normal (clickable)
└──────────────────────────┘
       ↓ (Click)
Action: Shows confirmation "Confirm you have paid this farmer in cash?"
```

### Initiate Transfer Button (Purple)
```
┌────────────────────────────────┐
│   [Initiate Transfer]          │ ← Normal (clickable)
└────────────────────────────────┘
       ↓ (Click)
Action: Opens dialog asking for transaction reference number
```

## Responsive Behavior

### Desktop View (Full Width)
```
┌────────────────────────────────────────────────────────────────────────┐
│ ☑ Farmer│ Amount │ Method │ Account  │ Status │ Actions │
└────────────────────────────────────────────────────────────────────────┘
All 6 columns visible in single row
```

### Smaller Desktop (Scroll if needed)
```
┌─────────────────────────────────────────────────────────┐→
│ ☑ Farmer│ Amount │ Method │ Account  │ Status │ Actions │
└─────────────────────────────────────────────────────────┘
May require horizontal scroll for very small screens
```

## Interaction Examples

### Selecting a Single Farmer
```
BEFORE:
☐ Mary Njeri    (No card shown)

Click checkbox ↓

AFTER:
☑ Mary Njeri    
╔════════════════════════════════════════════════════════╗
║ 🔵 Ready for Payment (1 selected)                     ║
║    Total Amount: KES 20,000                           ║
╚════════════════════════════════════════════════════════╝
```

### Selecting All Farmers
```
BEFORE:
☐ Select All Checkbox
☐ John Kipchoge
☐ Mary Njeri
☐ David Koech
(No card shown)

Click header checkbox ↓

AFTER:
☑ Select All Checkbox
☑ John Kipchoge
☑ Mary Njeri
☑ David Koech
╔════════════════════════════════════════════════════════╗
║ 🔵 Ready for Payment (3 selected)                     ║
║    Total Amount: KES 75,000                           ║
╚════════════════════════════════════════════════════════╝
```

### Taking an Action
```
BEFORE:
☑ Mary Njeri │ 20,000 │ BANK │ 4010008 │ ⏳ PENDING │ [Approve]

Click [Approve] button ↓

A dialog appears:
┌─────────────────────────────────────┐
│ Enter payment method:               │
│ (cash/mpesa/bank)                   │
│                                     │
│ [____________________]              │
│ [Cancel]  [OK]                      │
└─────────────────────────────────────┘

Manager types "bank" ↓

AFTER:
☑ Mary Njeri │ 20,000 │ BANK │ 4010008 │ ⚠️ APPROVED │ [Initiate]
(Status changed from PENDING to APPROVED)
(Button changed from [Approve] to [Initiate Transfer])
(Selection still maintained)
```

## Keyboard Navigation

```
Tab → Navigate to next element
  ↓
[Checkbox] → Space to toggle
  ↓
[Action Button] → Enter to activate
```

## Touch/Mobile Interaction

```
Tap checkbox → Select/deselect farmer
Tap + Hold → Show context menu (optional)
Tap button → Activate action
Swipe left/right → Scroll if needed on small screens
```

---

**These examples show the complete visual representation of the farmer payment list feature.**
