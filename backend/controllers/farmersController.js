const Farmer = require('../models/farmer');
const User = require('../models/user');

// List farmers for manager's shop
exports.listFarmers = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    
    // Validate that manager has a shopId
    if (!shopId) {
      console.error('Manager has no shopId:', req.user);
      return res.status(400).json({
        success: false,
        message: 'Manager is not associated with any shop'
      });
    }

    // Find farmers for this shop
    const farmers = await Farmer.find({ shopId, status: { $ne: 'deleted' } })
      .select('-__v')
      .lean();
    
    // Log success for debugging
    console.log(`Found ${farmers.length} farmers for shop ${shopId}`);
    
    return res.json({
      success: true,
      data: farmers
    });
  } catch (err) {
    console.error('listFarmers error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load farmers. ' + (err.message || 'Server error')
    });
  }
};

// Suspend farmer (soft)
exports.suspendFarmer = async (req, res) => {
  try {
    const farmerId = req.params.id;
    const farmer = await Farmer.findById(farmerId);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found' });
    if (farmer.shopId !== req.user.shopId) return res.status(403).json({ success: false, message: 'Forbidden' });
    farmer.status = 'suspended';
    farmer.suspendedAt = new Date();
    farmer.suspendedBy = req.user._id;
    farmer.suspensionReason = req.body.reason || '';
    await farmer.save();
    // Also mark the linked user as inactive
    await User.findByIdAndUpdate(farmer.userId, { isActive: false });
    res.json({ success: true, data: farmer });
  } catch (err) {
    console.error('suspendFarmer error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Unsuspend/reactivate farmer
exports.unsuspendFarmer = async (req, res) => {
  try {
    const farmerId = req.params.id;
    const farmer = await Farmer.findById(farmerId);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found' });
    if (farmer.shopId !== req.user.shopId) return res.status(403).json({ success: false, message: 'Forbidden' });
    farmer.status = 'active';
    farmer.suspendedAt = undefined;
    farmer.suspendedBy = undefined;
    farmer.suspensionReason = undefined;
    await farmer.save();
    await User.findByIdAndUpdate(farmer.userId, { isActive: true });
    res.json({ success: true, data: farmer });
  } catch (err) {
    console.error('unsuspendFarmer error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Soft-delete farmer
exports.deleteFarmer = async (req, res) => {
  try {
    const farmerId = req.params.id;
    const farmer = await Farmer.findById(farmerId);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found' });
    if (farmer.shopId !== req.user.shopId) return res.status(403).json({ success: false, message: 'Forbidden' });
    farmer.status = 'deleted';
    await farmer.save();
    await User.findByIdAndUpdate(farmer.userId, { isActive: false });
    res.json({ success: true, data: farmer });
  } catch (err) {
    console.error('deleteFarmer error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get current authenticated farmer profile
exports.getMyProfile = async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ userId: req.user._id }).select('-__v').lean();
    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer profile not found' });
    }
    res.json({ success: true, data: farmer });
  } catch (err) {
    console.error('getMyProfile error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
