const { connectDB } = require('../config/db');
const User = require('../models/user');
const Farmer = require('../models/farmer');
const MilkRecord = require('../models/milkrecord');
const { Shop } = require('../models/shop');
const Payment = require('../models/payment');
const { PAYMENT_STATUS } = require('../utils/constants');

async function main() {
  await connectDB();

  // Lookup seeded users and profiles
  const manager = await User.findOne({ username: 'manager1' });
  const manager2 = await User.findOne({ username: 'manager2' });
  const farmerUser1 = await User.findOne({ username: 'farmer1' });
  const farmerUser2 = await User.findOne({ username: 'farmer2' });

  if (!manager || !manager2 || !farmerUser1 || !farmerUser2) {
    console.error('Required seeded users not found. Please run seed script first.');
    process.exit(1);
  }

  const farmer1 = await Farmer.findOne({ userId: farmerUser1._id }).lean();
  const farmer2 = await Farmer.findOne({ userId: farmerUser2._id }).lean();

  if (!farmer1 || !farmer2) {
    console.error('Farmer profiles not found for seeded users.');
    process.exit(1);
  }

  // Find shops
  const shop1 = await Shop.findOne({ managerId: manager._id });
  const shop2 = await Shop.findOne({ managerId: manager2._id });

  if (!shop1 || !shop2) {
    console.error('Shops not found for managers.');
    process.exit(1);
  }

  console.log('Found manager, farmers and shops:');
  console.log({ manager: manager.username, manager2: manager2.username, farmer1: farmer1.farmerId, farmer2: farmer2.farmerId, shop1: shop1.name, shop2: shop2.name });

  // Helper to create a milk record
  async function createMilkRecord({ farmerId, shopId, recordedBy, date, firstAmount, secondAmount, rate }) {
    // Normalize date to day-start for uniqueness checks
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // Check for existing record (there's a unique index on farmerId + date + session)
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const existing = await MilkRecord.findOne({ farmerId, shopId, date: { $gte: dayStart, $lt: dayEnd } });
    if (existing) {
      console.log(`MilkRecord already exists for farmer ${farmerId} on ${dayStart.toISOString().slice(0,10)} at shop ${shopId}. Skipping insert.`);
      return existing;
    }

    const rec = new MilkRecord({
      farmerId,
      shopId,
      date: dayStart,
      firstCollection: firstAmount ? { amount: firstAmount, recordedAt: new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), 6, 15) } : undefined,
      secondCollection: secondAmount ? { amount: secondAmount, recordedAt: new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), 16, 30) } : undefined,
      ratePerLiter: rate || farmer1.pricePerLiter || 50,
      recordedBy
    });
    await rec.save();
    return rec;
  }

  const today = new Date();
  const periodStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const periodEnd = new Date(periodStart);
  periodEnd.setDate(periodEnd.getDate() + 1);

  // Create milk records:
  // Farmer 1: single shop -> shop1
  const f1r1 = await createMilkRecord({ farmerId: farmer1._id, shopId: shop1._id, recordedBy: manager._id, date: today, firstAmount: 3.5, secondAmount: 2.5, rate: farmer1.pricePerLiter });
  console.log('Created milk record for farmer1:', f1r1._id.toString());

  // Farmer 2: has two shops, record at both shops
  const f2r1 = await createMilkRecord({ farmerId: farmer2._id, shopId: shop1._id, recordedBy: manager._id, date: today, firstAmount: 2.0, secondAmount: 1.5, rate: farmer2.pricePerLiter });
  const f2r2 = await createMilkRecord({ farmerId: farmer2._id, shopId: shop2._id, recordedBy: manager2._id, date: today, firstAmount: 4.0, secondAmount: 3.0, rate: farmer2.pricePerLiter });
  console.log('Created milk records for farmer2:', f2r1._id.toString(), f2r2._id.toString());

  // Utility to compute totals for a farmer-shop period
  async function computeTotals(farmerId, shopId, start, end) {
    const recs = await MilkRecord.find({ farmerId, shopId, date: { $gte: start, $lt: end } });
    let totalLiters = 0;
    let weightedRateSum = 0; // for average if rates vary
    recs.forEach(r => {
      const first = r.firstCollection ? r.firstCollection.amount : 0;
      const second = r.secondCollection ? r.secondCollection.amount : 0;
      const liters = (first || 0) + (second || 0);
      totalLiters += liters;
      weightedRateSum += (r.ratePerLiter || 0) * liters;
    });
    const avgRate = totalLiters > 0 ? (weightedRateSum / totalLiters) : 0;
    const totalAmount = totalLiters * avgRate;
    return { totalLiters, avgRate: avgRate || 0, totalAmount, records: recs };
  }

  // Generate Payment documents (simulate controller logic)
  async function generatePaymentFor(farmerProfile, shop, createdByUser) {
    const totals = await computeTotals(farmerProfile._id, shop._id, periodStart, periodEnd);
    if (totals.totalLiters <= 0) {
      console.log(`No liters for farmer ${farmerProfile.farmerId} at shop ${shop.name} in period`);
      return null;
    }

    const payment = new Payment({
      farmerId: farmerProfile._id,
      shopId: shop._id,
      periodStart,
      periodEnd,
      totalLiters: totals.totalLiters,
      ratePerLiter: totals.avgRate || farmerProfile.pricePerLiter || 50,
      totalAmount: totals.totalAmount,
      paymentMethod: 'cash',
      // use constants from utils for status
      status: PAYMENT_STATUS.PENDING,
      createdBy: createdByUser._id,
      date: new Date()
    });
    await payment.save();
    console.log(`Created Payment ${payment._id} for farmer ${farmerProfile.farmerId} at shop ${shop.name}: amount=${payment.totalAmount}`);
    return payment;
  }

  // Create payments
  const p1 = await generatePaymentFor(farmer1, shop1, manager);
  // For farmer2, create one payment per shop
  const p2a = await generatePaymentFor(farmer2, shop1, manager);
  const p2b = await generatePaymentFor(farmer2, shop2, manager2);

  // Approve payments as manager(s)
  async function approvePayment(payment, approvingManager, method = 'mpesa', txRef = null) {
    if (!payment) return null;
    // Map approval to constants
    payment.status = PAYMENT_STATUS.APPROVED;
    // ensure method is lowercase and supported
    payment.paymentMethod = (method || 'cash').toLowerCase();
  payment.transactionReference = txRef || `TX-${Date.now()}`;
    payment.approvedBy = approvingManager._id;
    await payment.save();
    console.log(`Payment ${payment._id} approved by ${approvingManager.username}`);
    return payment;
  }

  await approvePayment(p1, manager, 'mpesa', 'MANAGER1-TX-100');
  if (p2a) await approvePayment(p2a, manager, 'cash', 'MANAGER1-CASH');
  if (p2b) await approvePayment(p2b, manager2, 'bank', 'MANAGER2-BANK-55');

  // Farmer confirms payments
  async function confirmPayment(payment, farmerUser) {
    if (!payment) return null;
    // Quick ownership check
    const farmerProfile = await Farmer.findOne({ userId: farmerUser._id });
    if (!farmerProfile) {
      console.warn('Farmer profile not found for user', farmerUser.username);
      return null;
    }
    if (payment.farmerId.toString() !== farmerProfile._id.toString()) {
      console.warn('Payment does not belong to farmer', farmerUser.username);
      return null;
    }
  // Mark as confirmed using constants
  payment.status = PAYMENT_STATUS.CONFIRMED;
  payment.confirmedBy = farmerUser._id;
    payment.confirmedAt = new Date();
    await payment.save();
    console.log(`Payment ${payment._id} confirmed by farmer ${farmerUser.username}`);
    return payment;
  }

  // Confirm payments (simulate farmer actions)
  if (p1) await confirmPayment(p1, farmerUser1);
  if (p2a) await confirmPayment(p2a, farmerUser2);
  if (p2b) await confirmPayment(p2b, farmerUser2);

  // List payments to validate
  const paymentsForManager1 = await Payment.find({ shopId: shop1._id }).populate('farmerId', 'farmerId firstName lastName').lean();
  console.log('\nPayments for Shop1:');
  paymentsForManager1.forEach(p => console.log(`- ${p._id} farmer=${p.farmerId.farmerId} amount=${p.totalAmount} status=${p.status}`));

  const paymentsForManager2 = await Payment.find({ shopId: shop2._id }).populate('farmerId', 'farmerId firstName lastName').lean();
  console.log('\nPayments for Shop2:');
  paymentsForManager2.forEach(p => console.log(`- ${p._id} farmer=${p.farmerId.farmerId} amount=${p.totalAmount} status=${p.status}`));

  console.log('\nE2E test completed.');
  process.exit(0);
}

main().catch(err => {
  console.error('E2E test failed:', err);
  process.exit(1);
});
