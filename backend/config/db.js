const mongoose = require('mongoose');

// Clear any existing model definitions
mongoose.models = {};
mongoose.modelSchemas = {};

/**
 * Connect to MongoDB with a small retry/backoff strategy.
 * Reads MONGODB_URI from env or defaults to mongodb://localhost:27017/milk_tracking
 */
const connectDB = async (opts = {}) => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/milk_tracking';
  const maxAttempts = opts.maxAttempts || parseInt(process.env.MONGO_CONNECT_MAX_ATTEMPTS, 10) || 5;
  const baseDelay = opts.baseDelay || 1000; // ms

  let attempt = 0;
  while (attempt < maxAttempts) {
    try {
      attempt += 1;
      await mongoose.connect(uri, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
      console.log('✅ MongoDB Connected');
      // Optional debug hook
      if (process.env.MONGO_DEBUG === 'true') mongoose.set('debug', true);
      return;
    } catch (err) {
      console.error(`❌ MongoDB connection attempt ${attempt} failed:`, err.message || err);
      if (attempt >= maxAttempts) {
        console.error(`❌ MongoDB connection failed after ${attempt} attempts. Giving up.`);
        process.exit(1);
      }
      const delay = baseDelay * Math.pow(2, attempt - 1);
      console.log(`⏳ Retrying MongoDB connection in ${delay}ms...`);
      await new Promise(res => setTimeout(res, delay));
    }
  }
};

module.exports = { connectDB };
