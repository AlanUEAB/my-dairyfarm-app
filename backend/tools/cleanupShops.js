// Clean up duplicate shops and verify dropdown works
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Shop } = require('../models/shop');

async function cleanup() {
  try {
    await connectDB();
    console.log('Connected to DB');

    // Find all shops and remove duplicates (keep first, delete rest with same name and location)
    const allShops = await Shop.find({}).sort({ createdAt: 1 });
    console.log(`\nTotal shops before cleanup: ${allShops.length}`);

    const seen = new Set();
    const toDelete = [];

    for (const shop of allShops) {
      const key = `${shop.name}|${shop.location}`;
      if (seen.has(key)) {
        toDelete.push(shop._id);
        console.log(`Duplicate found: ${shop.name} (${shop.location}) - will delete`);
      } else {
        seen.add(key);
      }
    }

    // Delete duplicates
    if (toDelete.length > 0) {
      const result = await Shop.deleteMany({ _id: { $in: toDelete } });
      console.log(`\nDeleted ${result.deletedCount} duplicate shops`);
    }

    // Verify
    const finalShops = await Shop.find({ isActive: true });
    console.log(`\nFinal shops (isActive=true): ${finalShops.length}`);
    finalShops.forEach(s => {
      console.log(`  ✓ ${s.name} (${s.location})`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

cleanup();
