// Delete all users except farmer1, shopkeeper1, and alvindore12
const mongoose = require('mongoose');
const User = require('../models/user');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/milk_tracking';
const keep = ['farmer1', 'shopkeeper1', 'alvindore12'];

async function run() {
  await mongoose.connect(MONGO_URI);
  const result = await User.deleteMany({ username: { $nin: keep } });
  console.log(`Deleted users: ${result.deletedCount}`);
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Error deleting users:', err);
  process.exit(1);
});
