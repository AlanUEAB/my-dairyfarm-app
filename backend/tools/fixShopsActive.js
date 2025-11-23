// Fix existing shops to ensure isActive is set to true
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Shop } = require('../models/shop');

async function fixShopsActive() {
  try {
    await connectDB();
    console.log('Connected to database');

    // Update all shops that don't have isActive set or have it as false
    const result = await Shop.updateMany(
      { isActive: { $in: [null, undefined, false] } },
      { isActive: true }
    );

    console.log(`Fixed ${result.modifiedCount} shops`);

    // Show all shops
    const allShops = await Shop.find().select('_id name location isActive createdAt').lean();
    console.log('\nAll shops:');
    allShops.forEach(shop => {
      console.log(`  - ${shop.name} (${shop.location}): isActive=${shop.isActive}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

fixShopsActive();
