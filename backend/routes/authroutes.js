const express = require('express');
const router = express.Router();

const { authenticate, requireRole } = require('../middleware/auth');
const { login, registerFarmer, registerManager, deleteAccount, changePassword } = require('../controllers/authController');
const { USER_ROLES } = require('../utils/constants');

// Authenticated users (farmer, shopkeeper, manager) can change their password
router.post('/change-password', authenticate, changePassword);

// Public endpoint for manager registration
router.post('/register-manager', registerManager);

router.post('/login', login);

// Only managers can register farmers
router.post('/register-farmer', authenticate, requireRole(USER_ROLES.MANAGER), registerFarmer);

// Authenticated manager can delete their own account
router.post('/delete-account', authenticate, deleteAccount);

module.exports = router;
