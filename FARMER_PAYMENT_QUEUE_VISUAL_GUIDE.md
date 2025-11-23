# Farmer Payment Queue - Visual Guide

## What the Manager Sees

### Page Header
```
┌─────────────────────────────────────────────────────────┐
│  FARMERS READY FOR PAYMENT                              │
│  Select farmers to process their payments from          │
│  approved milk records                                  │
└─────────────────────────────────────────────────────────┘
```

### Selection Summary (appears when farmers are selected)
```
┌──────────────────────────────────────────────────────────┐
│  Selected Farmers: 3                                     │
│  Total Amount to Pay: 45,000 KES                         │
└──────────────────────────────────────────────────────────┘
```

### Controls & Filters
```
┌─────────────────────────────────────────────────────────┐
│ [✓] Select all farmers  [Show All Details]              │
├─────────────────────────────────────────────────────────┤
│ [Dropdown: All Shops]  [Date From]  [Date To]  [Refresh] │
├─────────────────────────────────────────────────────────┤
│                   [Process 3 Farmers]                    │
└─────────────────────────────────────────────────────────┘
```

### Farmer Payment List (The Main Table)

#### Header Row
```
┌────┬─────────────────┬──────────────┬──────────┬────────────────────┬────────┐
│ ✓  │ FARMER NAME     │ TOTAL AMOUNT │  METHOD  │ ACCOUNT / PHONE     │ ACTION │
├────┼─────────────────┼──────────────┼──────────┼────────────────────┼────────┤
```

#### Example: 3 Farmers Ready for Payment

**Row 1: M-Pesa Payment**
```
│ ☑  │ John Mwangi      │ 15,000 KES  │ M-PESA   │ 📱 0712-345-678    │ Approve│
│    │ KAM Dairy Shop   │             │          │                    │        │
└────┴─────────────────┴──────────────┴──────────┴────────────────────┴────────┘
```

**Row 2: Bank Payment**
```
│ ☐  │ Alice Kipchoge   │ 18,500 KES  │ BANK     │ 🏦 1234-5678-90    │ Approve│
│    │ Nairobi Supplies │             │          │                    │        │
└────┴─────────────────┴──────────────┴──────────┴────────────────────┴────────┘
```

**Row 3: M-Pesa Payment**
```
│ ☑  │ Samuel Omondi    │ 11,500 KES  │ M-PESA   │ 📱 0723-456-789    │ Approve│
│    │ Western Dairy    │             │          │                    │        │
└────┴─────────────────┴──────────────┴──────────┴────────────────────┴────────┘
```

---

## Color Scheme

### Payment Method Badges
```
M-PESA          BANK            CASH
┌───────┐      ┌───────┐       ┌───────┐
│ MPESA │      │ BANK  │       │ CASH  │
└───────┘      └───────┘       └───────┘
  Blue          Green           Yellow
```

### Amount Display
```
15,000 KES
(Displayed in GREEN for easy visibility)
```

### Button States

**Approve Button (Active)**
```
┌────────┐
│ Approve│  ← Blue, clickable
└────────┘
```

**Approve Button (Disabled - when farmer is selected)**
```
┌────────┐
│ Approve│  ← Grayed out, not clickable
└────────┘
```

**Process Selected Button (with count)**
```
┌──────────────────┐
│ Process 3 Farmers│  ← Shows number of selected farmers
└──────────────────┘
```

---

## User Actions

### Action 1: Select Individual Farmer
```
Manager clicks checkbox next to farmer name
                ↓
Checkbox becomes checked (☑)
                ↓
Selection summary updates (e.g., "Selected Farmers: 1")
```

### Action 2: Select All Farmers
```
Manager clicks "Select all farmers" checkbox
                ↓
All farmer row checkboxes become checked
                ↓
"Select all farmers" checkbox shows as checked
                ↓
Selection summary shows total (e.g., "Selected Farmers: 5")
```

### Action 3: Approve Individual Farmer
```
Manager clicks "Approve" button on farmer row
                ↓
Modal popup appears asking for payment reference
                ↓
Manager enters reference (e.g., M-Pesa code)
                ↓
Payment is marked as approved/initiated
                ↓
Farmer is removed from list
```

### Action 4: Process Multiple Selected Farmers
```
Manager selects 3+ farmers with checkboxes
                ↓
Clicks "Process 3 Farmers" button
                ↓
Modal popup appears asking for payment reference
                ↓
Manager enters bulk payment reference
                ↓
All 3 farmers' payments are processed
                ↓
Selected farmers are removed from list
```

---

## Empty State (No Farmers to Pay)

```
┌──────────────────────────────────────────┐
│                                          │
│              📋                          │
│                                          │
│    No farmers ready for payment          │
│                                          │
│    Approved milk records from            │
│    shopkeepers will appear here          │
│                                          │
└──────────────────────────────────────────┘
```

---

## Loading State

```
┌──────────────────────────────────────────┐
│                                          │
│              ⟳ (spinning)                │
│                                          │
│        Loading farmers...                │
│                                          │
└──────────────────────────────────────────┘
```

---

## Column Details

### Column 1: Checkbox (✓)
- Click to select/deselect individual farmer
- All align in centered column
- Easy to click on touch devices

### Column 2: Farmer Name
- **Bold name:** e.g., "John Mwangi"
- **Smaller shop name below:** e.g., "KAM Dairy Shop"
- Shows both at a glance

### Column 3: Total Amount
- **Large, GREEN number:** e.g., "15,000 KES"
- Right-aligned for easy comparison
- Shows total milk payment amount

### Column 4: Payment Method
- **Colored badge:** M-PESA (Blue), BANK (Green), CASH (Yellow)
- Easy visual identification
- Tells manager which payment system to use

### Column 5: Account / Phone
- **Phone for M-Pesa:** 📱 0712-345-678
- **Account for Bank:** 🏦 1234-5678-90
- **Icon + number:** Easy to copy and use
- Monospace font for clarity

### Column 6: Action
- **"Approve" button** - blue, always visible
- Disabled when farmer is in the selected group
- One-click payment processing

---

## Mobile View (Small Screens)

Each farmer appears as a card:
```
┌──────────────────────────┐
│ ☑ John Mwangi           │
│   KAM Dairy Shop        │
│                          │
│ Amount: 15,000 KES      │
│ Method: M-PESA          │
│ Phone: 📱 0712-345-678  │
│                          │
│    [  Approve  ]        │
└──────────────────────────┘
```

---

## Data Source

This list is automatically populated from:
1. **Milk Records** - Dairy records submitted by farmers through shops
2. **Shopkeeper Approval** - Shopkeepers verify and approve the records
3. **Backend Processing** - System calculates payment amount
4. **Status "Approved"** - Only approved payments appear here

Manager never needs to manually enter data - it all comes from shopkeeper-approved milk records.

---

## Information Architecture

```
Manager Dashboard
    ↓
    ├─ My Farmers (to manage farmer data)
    ├─ Milk Records (to view approved records)
    ├─ PAYMENTS <- You Are Here
    │   ├─ Farmers Ready for Payment (this page)
    │   ├─ Payment History (completed payments)
    │   └─ Bulk Payments (for processing many at once)
    └─ Reports (payment statistics)
```

---

## Success Indicators

Manager knows the page is working when:

✅ **Page Loads**
- Farmers ready for payment appear immediately
- No "Page not found" errors

✅ **Selection Works**
- Clicking checkboxes marks farmers as selected
- "Select all farmers" checkbox selects everyone
- Selection summary updates

✅ **Payment Processing Works**
- Clicking "Approve" opens a modal
- Modal asks for payment reference
- After entering reference, payment is processed

✅ **Filtering Works** (Optional)
- Can filter by shop
- Can filter by date range
- "Refresh" button updates the list

✅ **Empty State Shows Correctly**
- When no farmers are ready, shows "No farmers ready for payment"
- When loading, shows spinner with "Loading farmers..."

---

## Key Design Principles

1. **Simplicity** - Show only what managers need to see
2. **Clarity** - Use colors and emojis to distinguish types
3. **Scanning** - Green amounts stand out for quick review
4. **Action** - One clear action per farmer: "Approve"
5. **Feedback** - Selection summary shows real-time count
6. **Context** - Shop name shown with farmer for clarity
7. **Usability** - Works on mobile, tablet, desktop
