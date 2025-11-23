const MilkRecord = require('../models/milkrecord');
const Farmer = require('../models/farmer');
const { USER_ROLES } = require('../utils/constants');

// Create a milk record (recordedBy is passed in body for demo)
exports.recordMilk = async (req, res) => {
  try {
    const { farmerId, session, volume, pricePerLiter, recordedBy, shopId, date } = req.body;
    if (!farmerId || !session || volume === undefined || !recordedBy || !shopId) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const farmer = await Farmer.findById(farmerId);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found' });

    // Auto-populate pricePerLiter from farmer's registered price if not provided
    const finalPrice = pricePerLiter !== undefined ? pricePerLiter : farmer.pricePerLiter;
    if (finalPrice === undefined || finalPrice === null) {
      return res.status(400).json({ success: false, message: 'Price per liter not set for this farmer. Please contact the manager.' });
    }

    const record = new MilkRecord({
      farmerId,
      session,
      volume,
      pricePerLiter: finalPrice,
      recordedBy,
      shopId,
      date: date ? new Date(date) : undefined,
      status: 'draft'
    });

    await record.save();
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    console.error('recordMilk error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get records by farmerId (query param)
exports.getMilkRecords = async (req, res) => {
  try {
    const { farmerId, shopId } = req.query;
    if (!farmerId) return res.status(400).json({ success: false, message: 'farmerId is required' });

    const query = { farmerId };
    
    // Add shop filter if specified
    if (shopId) {
      query.shopId = shopId;
    }
    
    if (session) query.session = session;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); query.date.$lte = e; }
    }

    const records = await MilkRecord.find(query)
      .populate({
        path: 'shopId',
        select: 'name location',
        populate: {
          path: 'managerId',
          select: 'username'
        }
      })
      .populate('recordedBy', 'username')
      .sort({ date: -1 });

    // Group by shop for summary
    const shopSummaries = {};
    records.forEach(record => {
      const shopId = record.shopId?._id?.toString() || 'unknown';
      if (!shopSummaries[shopId]) {
        shopSummaries[shopId] = {
          shopName: record.shopId?.name || 'Unknown Shop',
          totalVolume: 0,
          totalAmount: 0,
          count: 0
        };
      }
      shopSummaries[shopId].totalVolume += (record.volume || 0);
      shopSummaries[shopId].totalAmount += (record.totalAmount || 0);
      shopSummaries[shopId].count += 1;
    });

    // Calculate overall totals
    const totalVolume = records.reduce((s, r) => s + (r.volume || 0), 0);
    const totalAmount = records.reduce((s, r) => s + (r.totalAmount || 0), 0);

    res.json({ 
      success: true, 
      data: records,
      summary: { 
        totalVolume, 
        totalAmount, 
        count: records.length,
        byShop: shopSummaries 
      } 
    });
  } catch (err) {
    console.error('getMilkRecords error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get all records (optional filters)
exports.getAllMilkRecords = async (req, res) => {
  try {
    const { farmerId, startDate, endDate, session } = req.query;
    const query = {};
    if (farmerId) query.farmerId = farmerId;
    if (session) query.session = session;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); query.date.$lte = e; }
    }

    const records = await MilkRecord.find(query).sort({ date: -1 });
    res.json({ success: true, data: records });
  } catch (err) {
    console.error('getAllMilkRecords error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get milk records for the authenticated farmer (uses req.user from authenticate middleware)
exports.getMyMilkRecords = async (req, res) => {
  try {
    // req.user must be present (authenticate middleware)
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    // Find farmer profile by userId
    const farmer = await Farmer.findOne({ userId: user._id });
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer profile not found' });

    const { startDate, endDate, session } = req.query;
    const query = { farmerId: farmer._id };
    if (session) query.session = session;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); query.date.$lte = e; }
    }

    const records = await MilkRecord.find(query).sort({ date: -1 });

    // Map records to include expectedPayment using farmer.pricePerLiter (agreed price)
    const mapped = records.map(r => ({
      _id: r._id,
      date: r.date,
      session: r.session,
      volume: r.volume,
      recordedBy: r.recordedBy,
      recordedPricePerLiter: r.pricePerLiter,
      agreedPricePerLiter: farmer.pricePerLiter,
      expectedPayment: (r.volume || 0) * (farmer.pricePerLiter || 0),
      totalAmount: r.totalAmount
    }));

    const totalVolume = records.reduce((s, r) => s + (r.volume || 0), 0);
    const totalExpected = mapped.reduce((s, r) => s + (r.expectedPayment || 0), 0);

    res.json({ success: true, data: mapped, summary: { totalVolume, totalExpected, count: mapped.length, agreedPricePerLiter: farmer.pricePerLiter } });
  } catch (err) {
    console.error('getMyMilkRecords error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get milk records recorded by the authenticated user (shopkeeper view)
exports.getMyRecorded = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { startDate, endDate, status } = req.query;
    const query = { recordedBy: user._id };
    if (status) query.status = status;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); query.date.$lte = e; }
    }

    const records = await MilkRecord.find(query).sort({ date: -1 }).populate('farmerId', 'firstName lastName farmerId');
    res.json({ success: true, data: records });
  } catch (err) {
    console.error('getMyRecorded error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get pending milk summaries for the shopkeeper (grouped by farmer)
exports.getPendingForShopkeeper = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    // Determine shopId: prefer query param, otherwise use user's shopId
    const shopId = req.query.shopId || (user.shopId ? user.shopId.toString() : null);
    if (!shopId) return res.status(400).json({ success: false, message: 'shopId is required' });

    // Find records for this shop that are pending approval by shopkeeper (draft) or approved but not yet sent
    const records = await MilkRecord.find({ shopId, status: { $in: ['draft', 'approved_by_shopkeeper'] } })
      .populate('farmerId', 'firstName middleName lastName farmerId pricePerLiter')
      .sort({ date: -1 });

    // Aggregate by farmer
    const map = new Map();
    for (const r of records) {
      const f = r.farmerId;
      const key = f ? f._id.toString() : 'unknown';
      if (!map.has(key)) {
        map.set(key, {
          farmerId: key,
          externalFarmerId: f ? f.farmerId : undefined,
          name: f ? [f.firstName, f.middleName, f.lastName].filter(Boolean).join(' ') : 'Unknown',
          totalVolume: 0,
          totalExpected: 0,
          recordCount: 0,
          latestDate: null
        });
      }
      const item = map.get(key);
      const vol = r.volume || 0;
      const price = r.pricePerLiter || (r.farmerId && r.farmerId.pricePerLiter) || 0;
      item.totalVolume += vol;
      item.totalExpected += vol * price;
      item.recordCount += 1;
      if (!item.latestDate || new Date(r.date) > new Date(item.latestDate)) item.latestDate = r.date;
    }

    // Convert to array sorted by totalVolume desc
    const summary = Array.from(map.values()).sort((a, b) => b.totalVolume - a.totalVolume);

    res.json({ success: true, data: summary, count: summary.length });
  } catch (err) {
    console.error('getPendingForShopkeeper error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Approve a milk record (shopkeeper)
exports.approveMilkRecord = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const rec = await MilkRecord.findById(id).populate('farmerId', 'firstName middleName lastName farmerId pricePerLiter');
    if (!rec) return res.status(404).json({ success: false, message: 'Record not found' });

    // Only the user who recorded the record (or a manager) should be allowed
    if (String(rec.recordedBy) !== String(user._id) && user.role !== USER_ROLES.MANAGER) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    rec.status = 'approved_by_shopkeeper';
    rec.approvedBy = user._id;
    rec.approvedAt = new Date();
    await rec.save();

    // Build a concise farmer summary so the UI can show totals after approval
    const farmerId = rec.farmerId ? rec.farmerId._id : rec.farmerId;
    const totals = await MilkRecord.aggregate([
      { $match: { farmerId: farmerId, shopId: rec.shopId, status: { $in: ['draft','approved_by_shopkeeper'] } } },
      { $group: { _id: '$farmerId', totalVolume: { $sum: '$volume' }, count: { $sum: 1 }, totalExpected: { $sum: { $multiply: ['$volume', '$pricePerLiter'] } } } }
    ]);

    const farmerSummary = totals.length ? totals[0] : { _id: farmerId, totalVolume: 0, count: 0, totalExpected: 0 };

    res.json({ success: true, data: rec, farmerSummary });
  } catch (err) {
    console.error('approveMilkRecord error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Send record to manager for payment (shopkeeper)
exports.sendToManager = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const rec = await MilkRecord.findById(id).populate('shopId').populate('farmerId', 'firstName middleName lastName farmerId');
    if (!rec) return res.status(404).json({ success: false, message: 'Record not found' });

    // Only the user who recorded the record (or a manager) should be allowed
    if (String(rec.recordedBy) !== String(user._id) && user.role !== USER_ROLES.MANAGER) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    // Mark as sent
    rec.status = 'sent_to_manager';
    rec.sentToManagerBy = user._id;
    rec.sentToManagerAt = new Date();
    await rec.save();

    // Build a concise farmer summary to show remaining pending totals
    const farmerId = rec.farmerId ? rec.farmerId._id : rec.farmerId;
    const totals = await MilkRecord.aggregate([
      { $match: { farmerId: farmerId, shopId: rec.shopId._id || rec.shopId, status: { $in: ['draft','approved_by_shopkeeper'] } } },
      { $group: { _id: '$farmerId', totalVolume: { $sum: '$volume' }, count: { $sum: 1 }, totalExpected: { $sum: { $multiply: ['$volume', '$pricePerLiter'] } } } }
    ]);

    const farmerSummary = totals.length ? totals[0] : { _id: farmerId, totalVolume: 0, count: 0, totalExpected: 0 };

    // Optionally, send notification to manager here (out of scope)

    res.json({ success: true, data: rec, farmerSummary });
  } catch (err) {
    console.error('sendToManager error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Approve a milk record (shopkeeper)
exports.approveMilkRecord = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const rec = await MilkRecord.findById(id);
    if (!rec) return res.status(404).json({ success: false, message: 'Record not found' });

    // Only the user who recorded the record (or a shopkeeper) should be allowed
    if (String(rec.recordedBy) !== String(user._id) && user.role !== USER_ROLES.MANAGER) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    rec.status = 'approved_by_shopkeeper';
    rec.approvedBy = user._id;
    rec.approvedAt = new Date();
    await rec.save();

    res.json({ success: true, data: rec });
  } catch (err) {
    console.error('approveMilkRecord error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Send record to manager for payment (shopkeeper)
exports.sendToManager = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const rec = await MilkRecord.findById(id).populate('shopId');
    if (!rec) return res.status(404).json({ success: false, message: 'Record not found' });

    // Only the user who recorded the record (or a shopkeeper) should be allowed
    if (String(rec.recordedBy) !== String(user._id) && user.role !== USER_ROLES.MANAGER) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    // Ensure at least approved by shopkeeper before sending, but allow send if you choose
    rec.status = 'sent_to_manager';
    rec.sentToManagerBy = user._id;
    rec.sentToManagerAt = new Date();
    await rec.save();

    // Optionally, notify manager here (out of scope)

    res.json({ success: true, data: rec });
  } catch (err) {
    console.error('sendToManager error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};