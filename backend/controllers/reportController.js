const mongoose = require('mongoose');
const { MilkRecord } = require('../models/milkrecord');
const { Payment } = require('../models/payment');
const Farmer = require('../models/farmer');

// Helper to parse dates and enforce range limits
function parseDateRange(fromStr, toStr) {
  const to = toStr ? new Date(toStr) : new Date();
  const from = fromStr ? new Date(fromStr) : new Date(new Date(to).setDate(to.getDate() - 30));
  if (isNaN(from) || isNaN(to)) return null;
  if (from > to) return null;
  return { from, to };
}

const VALID_GRANULARITIES = ['daily', 'weekly', 'monthly'];

exports.instantReport = async (req, res) => {
  try {
    const user = req.user;
    const { farmerId, from: fromStr, to: toStr, granularity = 'daily', includeByShop, includePayments } = req.query;

    if (!VALID_GRANULARITIES.includes(granularity)) {
      return res.status(400).json({ success: false, message: 'Invalid granularity' });
    }

    const range = parseDateRange(fromStr, toStr);
    if (!range) return res.status(400).json({ success: false, message: 'Invalid date range' });

    // Guard: max 365 days by default
    const maxDays = 365;
    const diffDays = Math.ceil((range.to - range.from) / (1000 * 60 * 60 * 24));
    if (diffDays > maxDays) {
      return res.status(400).json({ success: false, message: `Date range too large (max ${maxDays} days)` });
    }

  const match = { date: { $gte: range.from, $lte: range.to } };

    // Access control and scoping
    if (farmerId) {
      if (!mongoose.Types.ObjectId.isValid(farmerId)) {
        return res.status(400).json({ success: false, message: 'Invalid farmerId' });
      }
      // If shopkeeper, ensure farmer belongs to shopkeeper's shop(s)
      if (user.role === 'shopkeeper') {
        const farmer = await Farmer.findById(farmerId).lean();
        if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found' });
        const manages = (farmer.shops || []).some(s => String(s.shopId) === String(user.shopId));
        if (!manages) return res.status(403).json({ success: false, message: 'Forbidden' });
      }
      match.farmerId = mongoose.Types.ObjectId(farmerId);
    } else {
      // No farmerId provided
      if (user.role === 'farmer') {
        // Find farmer profile for this user
        const farmer = await Farmer.findOne({ userId: user._id }).lean();
        if (!farmer) return res.status(404).json({ success: false, message: 'Farmer profile not found' });
        match.farmerId = mongoose.Types.ObjectId(farmer._id);
      } else if (user.role === 'shopkeeper') {
        // Scope to shopkeeper's shop
        if (!user.shopId) return res.status(400).json({ success: false, message: 'Shopkeeper has no shop assigned' });
        match.shopId = mongoose.Types.ObjectId(user.shopId);
      }
      // manager: no extra scoping
    }

    // Map granularity -> mongo dateTrunc unit
    const unitMap = { daily: 'day', weekly: 'week', monthly: 'month' };
    const unit = unitMap[granularity];

    const pipeline = [
      { $match: match },
      {
        $addFields: {
          periodStart: { $dateTrunc: { date: '$date', unit } }
        }
      },
      {
        $group: {
          _id: '$periodStart',
          totalVolume: { $sum: '$volume' },
          totalAmount: { $sum: '$totalAmount' },
          avgPricePerLiter: { $avg: '$pricePerLiter' }
        }
      },
      { $sort: { _id: 1 } }
    ];

    const series = await MilkRecord.aggregate(pipeline).allowDiskUse(true);

    // Summary totals
    const summaryAgg = await MilkRecord.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalVolume: { $sum: '$volume' },
          totalAmount: { $sum: '$totalAmount' },
          avgPricePerLiter: { $avg: '$pricePerLiter' }
        }
      }
    ]);

    const summary = summaryAgg[0] || { totalVolume: 0, totalAmount: 0, avgPricePerLiter: 0 };

    // Optionally include payments aggregated by the same period
    let paymentsByPeriod = [];
    if (includePayments === '1' || includePayments === 'true') {
      const payPipeline = [
        { $match: { periodStart: { $gte: range.from, $lte: range.to } } },
        { $addFields: { periodStartTrunc: { $dateTrunc: { date: '$periodStart', unit } } } },
        { $group: { _id: '$periodStartTrunc', paymentsReceived: { $sum: '$amount' } } },
        { $sort: { _id: 1 } }
      ];
      // Scope payments if farmerId or manager/shop scoping applied
      if (match.farmerId) payPipeline[0].$match.farmerId = match.farmerId;
      if (match.shopId) payPipeline[0].$match.shopId = match.shopId;
      paymentsByPeriod = await Payment.aggregate(payPipeline).allowDiskUse(true);
    }

    // Optionally include breakdown by shop for shopkeepers/manager
    let byShop = null;
    if (includeByShop === '1' || includeByShop === 'true' || user.role === 'shopkeeper') {
      const shopPipeline = [
        { $match: match },
        { $group: { _id: '$shopId', totalVolume: { $sum: '$volume' }, totalAmount: { $sum: '$totalAmount' } } }
      ];
      const shopAgg = await MilkRecord.aggregate(shopPipeline).allowDiskUse(true);
      // Optionally populate shop names (lightweight) - attempt lookup if Shop model exists
      byShop = shopAgg.map(s => ({ shopId: s._id, totalVolume: s.totalVolume, totalAmount: s.totalAmount }));
    }

    // Merge payments into series
    const paymentsMap = new Map();
    paymentsByPeriod.forEach(p => paymentsMap.set(p._id.toISOString(), p.paymentsReceived));

    const seriesOut = series.map(s => {
      const key = (s._id instanceof Date) ? s._id.toISOString() : new Date(s._id).toISOString();
      return {
        periodStart: s._id,
        totalVolume: s.totalVolume,
        totalAmount: s.totalAmount,
        avgPricePerLiter: s.avgPricePerLiter,
        paymentsReceived: paymentsMap.get(key) || 0
      };
    });

    res.json({ success: true, summary, series: seriesOut, byShop });
  } catch (err) {
    console.error('instantReport error', err);
    res.status(500).json({ success: false, message: 'Server error generating report' });
  }
};
