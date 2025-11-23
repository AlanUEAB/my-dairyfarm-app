const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const reportController = require('../controllers/reportController');
const mongoose = require('mongoose');
const Farmer = require('../models/farmer');
const { MilkRecord } = require('../models/milkrecord');
const { Payment } = require('../models/payment');
const User = require('../models/user');

// Helper function to parse date range
function parseDateRange(fromStr, toStr) {
  const to = toStr ? new Date(toStr) : new Date();
  const from = fromStr ? new Date(fromStr) : new Date(new Date(to).setDate(to.getDate() - 30));
  if (isNaN(from) || isNaN(to)) return null;
  if (from > to) return null;
  return { from, to };
}

// GET /reports/milk - Milk data report
router.get('/milk', authenticate, async (req, res) => {
  try {
    const user = req.user;
    const { from: fromStr, to: toStr, farmerId } = req.query;

    const range = parseDateRange(fromStr, toStr);
    if (!range) {
      return res.status(400).json({ success: false, message: 'Invalid date range' });
    }

    const match = { 
      date: { $gte: range.from, $lte: range.to }
    };

    // Apply farmerId filter if provided
    if (farmerId) {
      if (!mongoose.Types.ObjectId.isValid(farmerId)) {
        return res.status(400).json({ success: false, message: 'Invalid farmerId' });
      }
      match.farmerId = mongoose.Types.ObjectId(farmerId);
    }

    // Scope based on user role
    if (user.role === 'farmer') {
      const farmer = await Farmer.findOne({ userId: user._id }).lean();
      if (!farmer) {
        return res.status(404).json({ success: false, message: 'Farmer profile not found' });
      }
      match.farmerId = mongoose.Types.ObjectId(farmer._id);
    } else if (user.role === 'shopkeeper') {
      if (!user.shopId) {
        return res.status(400).json({ success: false, message: 'Shopkeeper has no shop assigned' });
      }
      match.shopId = mongoose.Types.ObjectId(user.shopId);
    }
    // Manager: no extra scoping

    // Fetch milk records with farmer details
    const milkRecords = await MilkRecord.aggregate([
      { $match: match },
      {
        $lookup: {
          from: 'farmers',
          localField: 'farmerId',
          foreignField: '_id',
          as: 'farmerData'
        }
      },
      { $unwind: { path: '$farmerData', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'recordedBy',
          foreignField: '_id',
          as: 'userData'
        }
      },
      { $unwind: { path: '$userData', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          date: 1,
          farmerName: {
            $concat: [
              { $ifNull: ['$farmerData.firstName', ''] },
              ' ',
              { $ifNull: ['$farmerData.lastName', ''] }
            ]
          },
          shopkeeperName: { $ifNull: ['$userData.name', 'N/A'] },
          volume: {
            $add: [
              { $ifNull: ['$firstCollection.amount', 0] },
              { $ifNull: ['$secondCollection.amount', 0] }
            ]
          },
          amount: {
            $multiply: [
              {
                $add: [
                  { $ifNull: ['$firstCollection.amount', 0] },
                  { $ifNull: ['$secondCollection.amount', 0] }
                ]
              },
              '$ratePerLiter'
            ]
          }
        }
      },
      { $sort: { date: -1 } }
    ]);

    res.json(milkRecords);
  } catch (err) {
    console.error('Milk report error:', err);
    res.status(500).json({ success: false, message: 'Error generating milk report' });
  }
});

// GET /reports/payments - Payment data report
router.get('/payments', authenticate, async (req, res) => {
  try {
    const user = req.user;
    const { from: fromStr, to: toStr, shopkeeperId } = req.query;

    const range = parseDateRange(fromStr, toStr);
    if (!range) {
      return res.status(400).json({ success: false, message: 'Invalid date range' });
    }

    const match = {
      approvedAt: { $gte: range.from, $lte: range.to }
    };

    // Scope based on user role
    if (user.role === 'farmer') {
      const farmer = await Farmer.findOne({ userId: user._id }).lean();
      if (!farmer) {
        return res.status(404).json({ success: false, message: 'Farmer profile not found' });
      }
      match.farmerId = mongoose.Types.ObjectId(farmer._id);
    } else if (user.role === 'shopkeeper') {
      if (!user.shopId) {
        return res.status(400).json({ success: false, message: 'Shopkeeper has no shop assigned' });
      }
      match.shopId = mongoose.Types.ObjectId(user.shopId);
    }

    // Fetch payment records with farmer details
    const payments = await Payment.aggregate([
      { $match: match },
      {
        $lookup: {
          from: 'farmers',
          localField: 'farmerId',
          foreignField: '_id',
          as: 'farmerData'
        }
      },
      { $unwind: { path: '$farmerData', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          date: '$approvedAt',
          farmerName: {
            $concat: [
              { $ifNull: ['$farmerData.firstName', ''] },
              ' ',
              { $ifNull: ['$farmerData.lastName', ''] }
            ]
          },
          amount: '$totalAmount',
          method: {
            $toUpper: '$paymentMethod'
          },
          status: {
            $cond: [
              { $ifNull: ['$approvedAt', false] },
              'Completed',
              'Pending'
            ]
          }
        }
      },
      { $sort: { date: -1 } }
    ]);

    res.json(payments);
  } catch (err) {
    console.error('Payments report error:', err);
    res.status(500).json({ success: false, message: 'Error generating payments report' });
  }
});

// GET /reports/users - User data report
router.get('/users', authenticate, async (req, res) => {
  try {
    const user = req.user;

    // Only managers and admins can view all users
    if (user.role !== 'manager' && user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only managers can view user reports' });
    }

    const { from: fromStr, to: toStr } = req.query;

    const range = parseDateRange(fromStr, toStr);
    if (!range) {
      return res.status(400).json({ success: false, message: 'Invalid date range' });
    }

    // Fetch all users created within the date range
    // Select actual stored fields (firstName/middleName/lastName and isActive)
    const users = await User.find({
      createdAt: { $gte: range.from, $lte: range.to }
    }).select('firstName middleName lastName email role isActive createdAt').lean();

    // Format the response and build a display name from name parts
    const formattedUsers = users.map(u => ({
      name: [u.firstName, u.middleName, u.lastName].filter(Boolean).join(' '),
      email: u.email,
      role: u.role,
      active: u.isActive !== false,
      createdAt: u.createdAt
    }));

    res.json({ success: true, data: formattedUsers });
  } catch (err) {
    console.error('Users report error:', err);
    res.status(500).json({ success: false, message: 'Error generating users report' });
  }
});

// Instant reports: totals and time-series by day/week/month
router.get('/instant', authenticate, reportController.instantReport);

// Root placeholder
router.get('/', (req, res) => {
  res.json({ success: true, message: 'Reports root placeholder' });
});

module.exports = router;
