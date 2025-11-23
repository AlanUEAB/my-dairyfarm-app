const jwt = require('jsonwebtoken');
const User = require('../models/user');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_in_production';

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader) return res.status(401).json({ success: false, message: 'Missing Authorization header' });
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ success: false, message: 'Invalid Authorization format' });
    const token = parts[1];
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id).select('-password');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid token: user not found' });
    if (!user.isActive) return res.status(403).json({ success: false, message: 'User account is disabled' });
    req.user = user;
    next();
  } catch (err) {
    console.error('auth.authenticate error', err.message);
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    // Support passing a single role string or an array of allowed roles
    if (Array.isArray(role)) {
      if (!role.includes(req.user.role)) return res.status(403).json({ success: false, message: 'Forbidden' });
    } else {
      if (req.user.role !== role) return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
