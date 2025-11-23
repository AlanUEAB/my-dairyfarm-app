const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { USER_ROLES } = require('../utils/constants');
const { Shop } = require('../models/shop');
const User = require('../models/user');
const Farmer = require('../models/farmer');
const bcrypt = require('bcryptjs');

// IMPORTANT: Specific routes must come BEFORE generic routes like GET /
// So /dropdown/all must come before GET /

// Shop dropdown for manager UI (used during registration)
// Return available shops for dropdowns to any authenticated user.
// Previously this was limited to managers; change allows all authenticated
// users (admin, manager, shopkeeper, farmer, etc.) to fetch the list so
// the frontend can always show registered shops.
router.get('/dropdown/all', authenticate, async (req, res) => {
	try {
		const shops = await Shop.find({ isActive: true })
			.select('_id name location managerName')
			.sort({ createdAt: -1 })
			.lean();

		res.json({ success: true, data: shops });
	} catch (err) {
		console.error('Dropdown shops error:', err);
		res.status(500).json({ success: false, message: 'Failed to fetch shops' });
	}
});

// List all shops (manager/frontend uses this)
router.get('/', authenticate, async (req, res) => {
  try {
    // Managers see all shops; others see only their assigned shop
    let query = {};
    if (req.user.role !== USER_ROLES.MANAGER) {
      query = { _id: req.user.shopId };
    }

    const shops = await Shop.find(query)
      .populate('managerId', 'username firstName middleName lastName')
      .select('_id name location managerName phoneNumber isActive')
      .lean();

    res.json({ success: true, data: shops });
  } catch (err) {
    console.error('List shops error:', err);
    res.status(500).json({ success: false, message: 'Failed to list shops' });
  }
});

// Search for shopkeepers by name
router.get('/search/shopkeepers', authenticate, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json([]);
    }

    const searchRegex = new RegExp(q, 'i');
    const shopkeepers = await User.find({
      role: 'shopkeeper',
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { username: searchRegex }
      ]
    })
    .select('_id firstName lastName username shopId')
    .lean();

    res.json(shopkeepers);
  } catch (err) {
    console.error('Search shopkeepers error:', err);
    res.status(500).json({ success: false, message: 'Failed to search shopkeepers' });
  }
});

// Search for shops by name or location
router.get('/search/shops', authenticate, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json([]);
    }

    const searchRegex = new RegExp(q, 'i');
    const shops = await Shop.find({
      isActive: true,
      $or: [
        { name: searchRegex },
        { location: searchRegex }
      ]
    })
    .select('_id name location')
    .lean();

    res.json(shops);
  } catch (err) {
    console.error('Search shops error:', err);
    res.status(500).json({ success: false, message: 'Failed to search shops' });
  }
});

// Test route to verify the router is working
router.get('/test', (req, res) => {
	res.json({ message: 'Shop routes working' });
});

// Debug POST to verify requests reach this router (unprotected)
router.post('/debug', (req, res) => {
	console.log('DEBUG /api/shops/debug received body:', req.body);
	res.json({ success: true, message: 'Debug endpoint reached', body: req.body });
});

// Search for farmer by ID or name
router.get('/farmers/search', authenticate, async (req, res) => {
	try {
		const { query } = req.query;
		if (!query) {
			return res.status(400).json({ success: false, message: 'Search query is required' });
		}
		const farmers = await Farmer.find({
			$or: [
				{ name: new RegExp(query, 'i') },
				{ farmerId: new RegExp(query, 'i') }
			]
		});
		res.json({ success: true, data: farmers });
	} catch (err) {
		console.error('Search farmer error:', err);
		res.status(500).json({ success: false, message: 'Failed to search farmers' });
	}
});

// Get shops for a specific farmer
router.get('/farmers/:farmerId/shops', authenticate, async (req, res) => {
	try {
		const { farmerId } = req.params;
		if (!farmerId) {
			return res.status(400).json({ success: false, message: 'Farmer ID is required' });
		}
		const farmer = await Farmer.findById(farmerId).populate('shops');
		if (!farmer) {
			return res.status(404).json({ success: false, message: 'Farmer not found' });
		}
		res.json({ success: true, data: farmer.shops });
	} catch (err) {
		console.error('Get farmer shops error:', err);
		res.status(500).json({ success: false, message: 'Failed to get farmer shops' });
	}
});

// Add a farmer to a shop
router.post('/farmers/:farmerId/shops', authenticate, async (req, res) => {
	try {
		const { farmerId } = req.params;
		const { shopId } = req.body;
    
		if (!farmerId || !shopId) {
			return res.status(400).json({ success: false, message: 'Farmer ID and Shop ID are required' });
		}

		const farmer = await Farmer.findById(farmerId);
		const shop = await Shop.findById(shopId);
    
		if (!farmer || !shop) {
			return res.status(404).json({ success: false, message: 'Farmer or shop not found' });
		}
    
		if (!farmer.shops.includes(shopId)) {
			farmer.shops.push(shopId);
			await farmer.save();
		}
    
		res.json({ success: true, message: 'Farmer added to shop successfully' });
	} catch (err) {
		console.error('Add farmer to shop error:', err);
		res.status(500).json({ success: false, message: 'Failed to add farmer to shop' });
	}
});

// Create a new shop (Manager only). Shopkeeper details are optional —
// allows registering a shop first, then assigning a shopkeeper later.
router.post('/', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
	try {
		const { name, location, managerName, phoneNumber } = req.body;

		if (!name || !location) {
			return res.status(400).json({ 
				success: false,
				message: 'Name and location are required'
			});
		}

		// Create shop - managerName and phoneNumber are optional
		// IMPORTANT: Explicitly set isActive to true so it appears in dropdown queries
		const shopData = { name, location, isActive: true };
		if (managerName) shopData.managerName = managerName;
		if (phoneNumber) shopData.phoneNumber = phoneNumber;

		const shop = new Shop(shopData);
		await shop.save();

		res.status(201).json({ success: true, data: { shop } });
	} catch (err) {
		console.error('Create shop error:', err);
		res.status(500).json({ success: false, message: 'Failed to create shop' });
	}
});

module.exports = router;
