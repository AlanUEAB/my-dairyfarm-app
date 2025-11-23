const express = require('express');
const router = express.Router();

// Simple test endpoint
router.get('/ping', (req, res) => {
  res.json({ message: 'pong', time: new Date().toISOString() });
});

module.exports = router;