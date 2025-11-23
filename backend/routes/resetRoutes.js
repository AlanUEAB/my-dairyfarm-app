const express = require('express');
const router = express.Router();
const { forgotPassword, resetPassword } = require('../controllers/resetController');

// Manager forgot password (request reset link)
router.post('/manager/forgot-password', forgotPassword);
// Manager reset password (with token)
router.post('/manager/reset-password/:token', resetPassword);

module.exports = router;
