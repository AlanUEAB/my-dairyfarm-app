# Farmer Payment List - UI Visual Guide

## Manager Payment Management Page Layout

```
┌─────────────────────────────────────────────────────────────────────┐
│                    PAYMENTS MANAGEMENT (Manager)                     │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │         Manager Aggregate Summary Cards                      │  │
│  ├──────────────────────────────────────────────────────────────┤  │
│  │ Total Due (shop): KES 150,000  │  Awaiting Admin: KES 50,000│  │
│  │ Total Paid: KES 500,000        │  Farmers Owed: 12          │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  [Generate Payment]                                                  │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 🔵 Ready for Payment (3 selected)                            │  │
│  │    Total Amount: KES 75,000                                  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ Farmer Payment List                                          │  │
│  ├──────────────────────────────────────────────────────────────┤  │
│  │                                                               │  │
│  │ ☑ Farmer Name  │ Amount  │ Method  │ Account │ Status │ Acts│  │
│  ├──────────────────────────────────────────────────────────────┤  │
│  │ ☑ John Kipchoge │ 25,000 │ M-PESA  │ 07123456 │ Approved│ Init│  │
│  │ ☐ Mary Njeri    │ 20,000 │ BANK    │ 4010008 │ Pending │ Appr│  │
│  │ ☑ David Koech   │ 30,000 │ CASH    │ -       │ Approved│ Conf│  │
│  │ ☐ Sarah Kariuki │ 15,000 │ M-PESA  │ 07234567 │ Pending │ Appr│  │
│  │ ☑ James Mutua   │ 40,000 │ BANK    │ 4020016 │ Approved│ Init│  │
│  │                                                               │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
```

## Column Descriptions

### 1. **Farmer Name** (with Checkbox)
- Checkbox for selecting the farmer
- Click to toggle selection
- Header checkbox selects/deselects all visible farmers
- Farmer's full name displayed next to checkbox

**Example:**
```
[☑] John Kipchoge
[☐] Mary Njeri
[☑] David Koech
```

### 2. **Total Amount**
- Payment amount in KES currency
- Formatted with currency symbol and thousands separator
- Green color for easy identification
- Right-aligned

**Example:**
```
25,000 KES
20,000 KES
40,000 KES
```

### 3. **Payment Method**
- Payment method as uppercase text
- Three options: M-PESA, BANK, or CASH
- Color-coded styling

**Example:**
```
M-PESA
BANK
CASH
M-PESA
```

### 4. **Account/Phone**
- Phone number for M-PESA payments (format: 07XXXXXXX)
- Account number for bank transfers (e.g., 4010008)
- Dash (-) for cash payments with no transfer details
- Gray color for secondary information

**Example:**
```
07123456
4010008
-
07234567
```

### 5. **Status**
- Current payment status as colored badge
- Status options:
  - **PENDING** (Yellow) - Waiting for manager approval
  - **APPROVED** (Green) - Manager approved, awaiting payment
  - **CONFIRMED** (Teal) - Payment completed
  - **REJECTED** (Red) - Payment rejected

**Visual:**
```
┌─────────────┐
│   PENDING   │  (Yellow background)
└─────────────┘

┌─────────────┐
│  APPROVED   │  (Green background)
└─────────────┘

┌─────────────┐
│  CONFIRMED  │  (Teal background)
└─────────────┘
```

### 6. **Actions**
- Manager action buttons for each farmer
- Buttons appear based on payment status
- Color-coded for easy identification

**Action Buttons:**

**PENDING Status:**
```
[Approve]  - Click to approve payment and choose method
```

**APPROVED + CASH:**
```
[Confirm Cash]  - Click to confirm cash payment was made
```

**APPROVED + M-PESA/BANK:**
```
[Initiate Transfer]  - Click to enter transaction reference
```

### Button Colors:
- **Approve** - Blue (#3b82f6)
- **Confirm Cash** - Green (#10b981)
- **Initiate Transfer** - Purple (#8b5cf6)

## Row Background Colors

Rows are color-coded based on payment status for quick visual identification:

```
Yellow Background (#fffbeb)  → PENDING - awaiting approval
Green Background (#f0fdf4)   → APPROVED - ready or in progress
Teal Background (#ecfdf5)    → CONFIRMED - completed
Red Background (#fef2f2)     → REJECTED - not proceeding
```

## Interactive Features

### Checkbox Selection
- Click checkbox to select/deselect individual farmer
- Selected state persists until unselected
- Visual feedback with checked appearance
- Header checkbox for batch selection

### Selection Summary
- "Ready for Payment" card appears when farmers are selected
- Shows count of selected farmers
- Displays total amount ready for payment
- Updates in real-time as selections change
- Cyan background for visual prominence

**Example:**
```
┌────────────────────────────────────────┐
│ 🔵 Ready for Payment (3 selected)     │
│    Total Amount: KES 95,000            │
└────────────────────────────────────────┘
```

### Action Buttons
- Click to perform manager actions
- May prompt for additional information (method, reference, confirmation)
- Disabled when not applicable to payment status
- Hover effects for better UX

## Workflow Examples

### Example 1: Manager Approving Pending Payments

1. Open Payments Management page
2. See farmers with PENDING status
3. Click checkbox next to "Mary Njeri" (PENDING, 20,000 KES)
4. Summary updates: "Ready for Payment (1 selected) - Total: 20,000 KES"
5. Click [Approve] button
6. Enter payment method (cash/mpesa/bank)
7. Status changes to APPROVED

### Example 2: Manager Confirming Cash Payments

1. View farmers with APPROVED status and CASH method
2. Click checkbox next to "David Koech" (CASH, 30,000 KES)
3. See summary update: "Ready for Payment (1 selected) - Total: 30,000 KES"
4. Click [Confirm Cash] button
5. Confirm the action in popup
6. Status changes to CONFIRMED

### Example 3: Manager Initiating Bank Transfers

1. Select multiple farmers with APPROVED + BANK status
2. Summary shows total amount for all selected farmers
3. For each farmer, click [Initiate Transfer]
4. Enter transaction reference number
5. Status changes to show transfer initiated

## Color Legend

```
FARMER NAME TEXT:     Dark Gray (#111827) - Primary information
AMOUNT:              Green (#059669) - Financial information
METHOD:              Dark Gray (#374151) - Secondary information
ACCOUNT:             Light Gray (#6b7280) - Tertiary information
STATUS BADGE:        Color-coded (Yellow/Green/Teal/Red)
BACKGROUND (HOVER):  Light Gray (#f9fafb) - Interaction feedback
```

## Responsive Behavior

The grid layout is designed for desktop use. On smaller screens:
- Grid columns maintain minimum widths
- Horizontal scroll may appear if needed
- Checkboxes and buttons remain accessible
- Selection functionality preserved

## Accessibility Features

- Checkbox inputs are properly labeled
- Action buttons have clear text labels
- Color coding supplemented with text status badges
- Proper contrast ratios for readability
- Keyboard navigation support for checkboxes and buttons

## Performance Notes

- Selection uses JavaScript Set for O(1) lookup
- No additional API calls for selection tracking
- Selection state cleared when data is reloaded
- Efficient re-rendering of selected summary
