// Test the dropdown endpoint
const axios = require('axios');
const { connectDB } = require('../config/db');
const { Shop } = require('../models/shop');

async function test() {
  try {
    await connectDB();
    console.log('Connected to DB');

    // Check existing shops
    const allShops = await Shop.find({});
    console.log(`\nTotal shops in DB: ${allShops.length}`);
    allShops.forEach(s => {
      console.log(`  - ${s.name} (${s.location}): isActive=${s.isActive}`);
    });

    // Check shops with isActive: true
    const activeShops = await Shop.find({ isActive: true });
    console.log(`\nActive shops (isActive=true): ${activeShops.length}`);
    activeShops.forEach(s => {
      console.log(`  - ${s.name}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

test();
