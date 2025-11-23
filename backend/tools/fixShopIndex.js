/**
 * Fix the Shop model's managerId index from unique to sparse
 * This allows multiple shops to have null managerId
 */

const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Shop } = require('../models/shop');

async function fixIndex() {
  try {
    console.log('Connecting to MongoDB...');
    await connectDB();
    
    console.log('Getting collection info...');
    const indexInfo = await Shop.collection.getIndexes();
    console.log('Current indexes:', Object.keys(indexInfo));
    
    // Check if managerId_1 index exists
    if (indexInfo.managerId_1) {
      console.log('Dropping managerId_1 index...');
      await Shop.collection.dropIndex('managerId_1');
    }
    
    // Check for unique constraint and drop if exists
    if (indexInfo.managerId_1_isActive_1) {
      console.log('Dropping managerId_1_isActive_1 index...');
      await Shop.collection.dropIndex('managerId_1_isActive_1');
    }
    
    console.log('Deleting shops with null managerId (if any)...');
    const result = await Shop.deleteMany({ managerId: null });
    console.log('Deleted', result.deletedCount, 'shops with null managerId');
    
    console.log('Creating new sparse index on managerId...');
    await Shop.collection.createIndex({ managerId: 1 }, { sparse: true });
    
    console.log('Creating index on isActive...');
    await Shop.collection.createIndex({ isActive: 1 });
    
    console.log('✅ Index fix complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

fixIndex();
