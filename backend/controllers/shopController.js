const { Shop } = require('../models/shop');
const { User } = require('../models/user');
const Farmer = require('../models/farmer');
const bcrypt = require('bcryptjs');

// Search for a farmer by name or ID
const searchFarmer = async (req, res) => {
  try {
    const { query } = req.query;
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
};

// Get shops for a specific farmer
const getFarmerShops = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const farmer = await Farmer.findById(farmerId).populate('shops');
    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }
    res.json({ success: true, data: farmer.shops });
  } catch (err) {
    console.error('Get farmer shops error:', err);
    res.status(500).json({ success: false, message: 'Failed to get farmer shops' });
  }
};

// Add farmer to a shop
const addFarmerToShop = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { shopId } = req.body;
    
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
};

// Create a new shop and manager
const createShop = async (req, res) => {
  try {
    const { name, location, managerName } = req.body;

    // Create manager's user account with username based on shop name
    const username = name.toLowerCase().replace(/\s+/g, '_') + '_manager';
    const password = Math.random().toString(36).slice(-8); // Generate random password

    const shopkeeper = new User({
      username,
      password: await bcrypt.hash(password, 10),
      role: 'shopkeeper'
    });
    await shopkeeper.save();

    // Create shop
    const shop = new Shop({
      name,
      location,
      managerName,
      managerId: shopkeeper._id
    });
    await shop.save();

    // Update manager with shop reference
    manager.shopId = shop._id;
    await manager.save();

    res.status(201).json({
      success: true,
      data: {
        shop,
        managerCredentials: {
          username,
          password // Include password only in response, never store plain text
        }
      }
    });
  } catch (err) {
    console.error('Create shop error:', err);
    res.status(500).json({ success: false, message: 'Failed to create shop' });
  }
};

// Add existing farmer to a shop
exports.addFarmerToShop = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { name, location, managerName } = req.body;

    // Find farmer
    const farmer = await Farmer.findById(farmerId);
    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    // Create shop with manager
    const { data: { shop } } = await exports.createShop({ body: { name, location, managerName } }, { 
      status: () => ({ json: (data) => data })
    });

    // Add farmer to shop
    shop.farmers.push({
      farmerId: farmer._id,
      status: 'active'
    });
    await shop.save();

    // Add shop to farmer's shops array if not using previous schema
    if (!farmer.shops) farmer.shops = [];
    farmer.shops.push({
      shopId: shop._id,
      status: 'active'
    });
    await farmer.save();

    res.json({ success: true, data: { shop, farmer } });
  } catch (err) {
    console.error('Add farmer to shop error:', err);
    res.status(500).json({ success: false, message: 'Failed to add farmer to shop' });
  }
};

// Get shops for a farmer
exports.getFarmerShops = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const farmer = await Farmer.findById(farmerId).populate({
      path: 'shops.shopId',
      select: 'name location managerName'
    });

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, data: farmer.shops });
  } catch (err) {
    console.error('Get farmer shops error:', err);
    res.status(500).json({ success: false, message: 'Failed to get farmer shops' });
  }
};

// Search for farmer by ID (for adding to shops)
exports.searchFarmer = async (req, res) => {
  try {
    const { farmerId } = req.query;
    const farmer = await Farmer.findOne({ farmerId }).select('-__v');

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, data: farmer });
  } catch (err) {
    console.error('Search farmer error:', err);
    res.status(500).json({ success: false, message: 'Failed to search for farmer' });
  }
};