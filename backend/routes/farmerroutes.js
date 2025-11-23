const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { USER_ROLES } = require('../utils/constants');
const { listFarmers, suspendFarmer, unsuspendFarmer, deleteFarmer, getMyProfile } = require('../controllers/farmersController');
const Farmer = require('../models/farmer');

// Allow authenticated users to fetch their own farmer profile
router.get('/me', authenticate, getMyProfile);

// Get farmer by ID (returns details including pricePerLiter for shopkeeper to use during milk recording)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const farmer = await Farmer.findById(req.params.id)
      .select('firstName lastName farmerId _id pricePerLiter shopId')
      .lean();
    
    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, data: farmer });
  } catch (err) {
    console.error('Get farmer error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Search farmers by name or ID
router.get('/search', authenticate, async (req, res) => {
  try {
    const query = req.query.q || req.query.term;
    if (!query || query.length < 2) {
      return res.json({ data: [] });
    }

    const searchRegex = new RegExp(query, 'i');
    const farmers = await Farmer.find({
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { farmerId: searchRegex }
      ]
    })
    .select('firstName lastName farmerId _id pricePerLiter')
    .limit(10)
    .lean();

    res.json({ data: farmers });
  } catch (err) {
    res.status(500).json({ message: 'Server error while searching farmers' });
  }
});

// All other routes here require authentication and either shopkeeper or manager role
router.use(authenticate, requireRole([USER_ROLES.SHOPKEEPER, USER_ROLES.MANAGER]));

// GET /api/farmers - list farmers for manager's shop
router.get('/', listFarmers);

// PATCH /api/farmers/:id/suspend
router.patch('/:id/suspend', suspendFarmer);

// PATCH /api/farmers/:id/unsuspend
router.patch('/:id/unsuspend', unsuspendFarmer);

// DELETE /api/farmers/:id - soft delete
router.delete('/:id', deleteFarmer);

module.exports = router;
