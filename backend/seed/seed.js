const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/user');
const Farmer = require('../models/farmer');
const MilkRecord = require('../models/milkrecord');
const { Shop } = require('../models/shop');
const Payment = require('../models/payment');

async function seed() {
  await connectDB();

  // Clean existing
  await mongoose.model('MilkRecord').deleteMany({});
  await mongoose.model('Farmer').deleteMany({});
  await mongoose.model('User').deleteMany({});
  await mongoose.model('Shop').deleteMany({});
  await mongoose.model('Payment').deleteMany({});

  // Create shopkeepers and managers, and their shops
  // Create a manager user who will register shopkeepers and initiate payments
  const adminUser = new User({
    username: 'admin',
    password: 'adminpass',
    role: 'manager',
    name: 'System Manager'
  });
  await adminUser.save();
  const shopkeeper1 = new User({ 
    username: 'shopkeeper1', 
    password: 'password123', 
    role: 'shopkeeper',
    name: 'James Shopkeeper',
    email: 'james.shopkeeper@example.com',
    telephone: '0712345678',
    idNumber: '12345678',
    createdBy: adminUser._id
  });
  await shopkeeper1.save();

  const shopkeeper2 = new User({
    username: 'shopkeeper2',
    password: 'password123',
    role: 'shopkeeper',
    name: 'Sarah Shopkeeper',
    email: 'sarah.shopkeeper@example.com',
    telephone: '0723456789',
    idNumber: '23456789',
    createdBy: adminUser._id
  });
  await shopkeeper2.save();

  // Create shops
  const shop1 = new Shop({
    name: 'Dairy Shop 1',
    location: 'City Center',
     managerId: shopkeeper1._id,
     managerName: shopkeeper1.name
  });
  await shop1.save();

  const shop2 = new Shop({
    name: 'Dairy Shop 2',
    location: 'Westlands',
     managerId: shopkeeper2._id,
     managerName: shopkeeper2.name
  });
  await shop2.save();

  // Update shopkeepers with their shop IDs
  shopkeeper1.shopId = shop1._id;
  shopkeeper2.shopId = shop2._id;
  await shopkeeper1.save();
  await shopkeeper2.save();

  // Create farmer 1 (single shop)
  const farmer1User = new User({ 
    username: 'farmer1', 
    password: 'farmerpass', 
    role: 'farmer',
    name: 'John Single'
  });
  await farmer1User.save();

  const farmer1 = new Farmer({
    userId: farmer1User._id,
    farmerId: 'F001',
    firstName: 'John',
    middleName: 'M',
    lastName: 'Single',
    phoneNumber: '+254700000001',
    shops: [{
      shopId: shop1._id,
      status: 'active'
    }],
    registeredBy: shopkeeper1._id,
    milkingSchedule: ['morning', 'evening'],
    collectionTimes: ['morning', 'evening'],
    pricePerLiter: 50
  });
  await farmer1.save();

  // Create farmer 2 (multiple shops)
  const farmer2User = new User({ 
    username: 'farmer2', 
    password: 'farmerpass', 
    role: 'farmer',
    name: 'Mary Multi'
  });
  await farmer2User.save();

  const farmer2 = new Farmer({
    userId: farmer2User._id,
    farmerId: 'F002',
    firstName: 'Mary',
    middleName: 'N',
    lastName: 'Multi',
    phoneNumber: '+254700000002',
    milkingSchedule: ['morning', 'evening'],
    shops: [
      {
        shopId: shop1._id,
        status: 'active'
      },
      {
        shopId: shop2._id,
        status: 'active'
      }
    ],
    registeredBy: shopkeeper1._id,
    collectionTimes: ['morning', 'evening'],
    pricePerLiter: 52
  });
    await farmer2.save();

  // Create milk records for Farmer 1 (single shop)
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Today's records for Farmer 1
  const f1rec1 = new MilkRecord({
    farmerId: farmer1._id,
    recordedBy: shopkeeper1._id,
    shopId: shop1._id,
    date: today,
    firstCollection: {
      amount: 3.5,
      recordedAt: new Date(today.setHours(6, 15))
    },
    secondCollection: {
      amount: 2.5,
      recordedAt: new Date(today.setHours(16, 30))
    },
    ratePerLiter: 50
  });
  await f1rec1.save();

  // Yesterday's records for Farmer 1
  const f1rec2 = new MilkRecord({
    farmerId: farmer1._id,
    recordedBy: shopkeeper1._id,
    shopId: shop1._id,
    date: yesterday,
    firstCollection: {
      amount: 3.0,
      recordedAt: new Date(yesterday.setHours(6, 10))
    },
    secondCollection: {
      amount: 2.8,
      recordedAt: new Date(yesterday.setHours(16, 20))
    },
    ratePerLiter: 50
  });
  await f1rec2.save();

  // Create milk records for Farmer 2 (multiple shops)
  // Records for Shop 1
  const f2rec1 = new MilkRecord({
    farmerId: farmer2._id,
    recordedBy: shopkeeper1._id,
    shopId: shop1._id,
    date: today,
    firstCollection: {
      amount: 4.0,
      recordedAt: new Date(today.setHours(7, 10))
    },
    secondCollection: {
      amount: 3.5,
      recordedAt: new Date(today.setHours(17, 15))
    },
    ratePerLiter: 52
  });
  await f2rec1.save();

  // Records for Shop 2
  const f2rec2 = new MilkRecord({
    farmerId: farmer2._id,
    recordedBy: shopkeeper2._id,
    shopId: shop2._id,
    date: today,
    firstCollection: {
      amount: 3.8,
      recordedAt: new Date(today.setHours(7, 5))
    },
    secondCollection: {
      amount: 3.2,
      recordedAt: new Date(today.setHours(17, 20))
    },
    ratePerLiter: 54 // Different rate at different shop
  });
  await f2rec2.save();

  // Create payments for testing
  // Payment for Farmer 1 (Pending)
  const payment1 = new Payment({
    farmerId: farmer1._id,
    shopId: shop1._id,
    periodStart: new Date(today.getFullYear(), today.getMonth(), 1),
    periodEnd: new Date(today.getFullYear(), today.getMonth(), 15),
    totalLiters: 80.5,
    ratePerLiter: 50,
    totalAmount: 4025,
  paymentMethod: 'mpesa',
  transactionReference: 'MPE123456789',
  status: 'pending',
    createdBy: shopkeeper1._id,
    date: today
  });
  await payment1.save();

  // Payment for Farmer 1 (Confirmed)
  const payment2 = new Payment({
    farmerId: farmer1._id,
    shopId: shop1._id,
    periodStart: new Date(today.getFullYear(), today.getMonth() - 1, 16),
    periodEnd: new Date(today.getFullYear(), today.getMonth() - 1, 31),
    totalLiters: 75.2,
    ratePerLiter: 50,
    totalAmount: 3760,
  paymentMethod: 'cash',
  status: 'confirmed',
    createdBy: shopkeeper1._id,
    confirmedBy: farmer1User._id,
    confirmedAt: new Date(today.getFullYear(), today.getMonth(), 1),
    date: new Date(today.getFullYear(), today.getMonth(), 1)
  });
  await payment2.save();

  // Payments for Farmer 2 (Multiple shops)
  // Shop 1 Payment (Approved by manager, ready for admin to process)
  const payment3 = new Payment({
    farmerId: farmer2._id,
    shopId: shop1._id,
    periodStart: new Date(today.getFullYear(), today.getMonth(), 1),
    periodEnd: new Date(today.getFullYear(), today.getMonth(), 15),
    totalLiters: 92.5,
    ratePerLiter: 52,
    totalAmount: 4810,
    paymentMethod: 'bank',
    transactionReference: 'BNK987654321',
    status: 'approved',
    createdBy: shopkeeper1._id,
    approvedBy: shopkeeper1._id,
    approvedAt: today,
    date: today
  });
  await payment3.save();

  // Shop 2 Payment (Confirmed)
  const payment4 = new Payment({
    farmerId: farmer2._id,
    shopId: shop2._id,
    periodStart: new Date(today.getFullYear(), today.getMonth(), 1),
    periodEnd: new Date(today.getFullYear(), today.getMonth(), 15),
    totalLiters: 88.0,
    ratePerLiter: 54,
    totalAmount: 4752,
  paymentMethod: 'mpesa',
  transactionReference: 'MPE987654321',
  status: 'confirmed',
    createdBy: shopkeeper2._id,
    confirmedBy: farmer2User._id,
    confirmedAt: today,
    date: today
  });
  await payment4.save();

  console.log('Test data seeded successfully!');
  console.log('\nTest Accounts:');
  console.log('Single Shop Farmer:');
  console.log('Username: farmer1');
  console.log('Password: farmerpass');
  console.log('\nMulti-Shop Farmer:');
  console.log('Username: farmer2');
  console.log('Password: farmerpass');
  console.log('\nShopkeepers:');
  console.log('Username: shopkeeper1 / shopkeeper2');
  console.log('Password: password123');
  console.log('\nManager (Admin):');
  console.log('Username: admin');
  console.log('Password: adminpass');
  
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
