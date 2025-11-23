const express = require('express');
const router = express.Router();
const { recordMilk, getMilkRecords, getAllMilkRecords, getMyMilkRecords, getMyRecorded, approveMilkRecord, sendToManager } = require('../controllers/milkcontroller');
const { authenticate, requireRole } = require('../middleware/auth');
const { USER_ROLES } = require('../utils/constants');

router.post('/record', authenticate, requireRole([USER_ROLES.SHOPKEEPER, USER_ROLES.MANAGER]), recordMilk);
router.get('/', getMilkRecords);
// Authenticated farmers can get their own records
router.get('/me', authenticate, getMyMilkRecords);
router.get('/all', getAllMilkRecords);

// Records recorded by the authenticated shopkeeper/recorder
router.get('/recorded', authenticate, requireRole([USER_ROLES.SHOPKEEPER, USER_ROLES.MANAGER]), getMyRecorded);

// Shopkeeper actions
// Get per-farmer pending summaries for the shop (shopkeeper UI)
router.get('/pending', authenticate, requireRole([USER_ROLES.SHOPKEEPER, USER_ROLES.MANAGER]), require('../controllers/milkcontroller').getPendingForShopkeeper);

router.patch('/:id/approve', authenticate, requireRole([USER_ROLES.SHOPKEEPER, USER_ROLES.MANAGER]), approveMilkRecord);
router.patch('/:id/send', authenticate, requireRole([USER_ROLES.SHOPKEEPER, USER_ROLES.MANAGER]), sendToManager);

module.exports = router;