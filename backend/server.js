const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const expressWs = require('express-ws');
require('dotenv').config();

// Import all models at startup
require('./models/user');
require('./models/farmer');
require('./models/milkrecord');
require('./models/payment');
require('./models/shop');
require('./models/suggestion');
require('./models/notification');

// Import notification service
const notificationService = require('./utils/notificationService');

const app = express();
// Enable WebSocket support
expressWs(app);

// Middleware
// Allow requests from the frontend with credentials (cookies/session).
// When credentials are used, Access-Control-Allow-Origin must be a specific origin
// (cannot be '*'). Read from env to make this configurable for other environments.
// In development we allow localhost with any port to make it easier to run the dev server
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const allowedOrigins = Array.isArray(process.env.FRONTEND_URLS)
  ? process.env.FRONTEND_URLS
  : (process.env.FRONTEND_URLS || FRONTEND_URL).split(',').map(s => s.trim());

// Log all requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

// CORS configuration
app.use(cors({
  origin: function(origin, callback) {
    console.log('CORS check for origin:', origin);
    // Allow requests with no origin (eg. curl, mobile apps)
    if (!origin) {
      console.log('No origin, allowing');
      return callback(null, true);
    }
    // Allow configured origins
    if (allowedOrigins.includes(origin)) {
      console.log('Origin in allowed list');
      return callback(null, true);
    }
    // Allow localhost origins in development (any port)
    try {
      const u = new URL(origin);
      if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
        console.log('Localhost origin, allowing');
        return callback(null, true);
      }
    } catch (e) {
      console.log('URL parse error:', e.message);
    }
    console.log('Origin not allowed');
    return callback(new Error('CORS policy: This origin is not allowed'), false);
  },
  credentials: true
}));
app.use(express.json());

// Database connection
const { connectDB } = require('./config/db');
connectDB();

// WebSocket endpoint - handles real-time notifications
app.ws('/ws', (ws, req) => {
  let userId = null;
  console.log('WebSocket connection attempt from client');

  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg);
      console.log('WebSocket received message:', data);
      
      // Handle user registration with their ID
      if (data.action === 'register' && data.userId) {
        userId = data.userId;
        console.log(`Registering user ${userId} for notifications`);
        notificationService.registerUserConnection(userId, ws);
        ws.send(JSON.stringify({ 
          action: 'registered', 
          message: `Connected as user ${userId}` 
        }));
        console.log(`User ${userId} registered successfully`);
      }
    } catch (err) {
      console.error('WebSocket message processing error:', err.message);
    }
  });

  ws.on('close', () => {
    if (userId) {
      console.log(`WebSocket closing for user ${userId}`);
      notificationService.unregisterUserConnection(userId, ws);
    } else {
      console.log('WebSocket closed without user registration');
    }
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err.message);
  });
});

// Routes
app.use('/api/auth', require('./routes/authroutes'));
app.use('/api/reset', require('./routes/resetRoutes'));
app.use('/api/farmers', require('./routes/farmerroutes'));
app.use('/api/milk', require('./routes/milkroutes'));
app.use('/api/payments', require('./routes/paymentroutes'));
app.use('/api/reports', require('./routes/reportroutes'));
app.use('/api/shops', require('./routes/shopRoutes'));
app.use('/api/suggestions', require('./routes/suggestionRoutes'));
app.use('/api/notifications', require('./routes/notificationroutes'));
app.use('/api/bulk-payments', require('./routes/bulkPaymentRoutes'));
app.use('/api/test', require('./routes/testRoutes'));
// Admin routes
app.use('/api/admin', require('./routes/adminRoutes'));

const PORT = process.env.PORT || 5011;
// Bind explicitly to 0.0.0.0 to ensure the server is reachable from localhost and other interfaces
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

// Global error handlers for unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Do not exit - keep server running
});