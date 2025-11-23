// Register new farmer with initial shop
exports.registerFarmer = async (req, res) => {
  try {
    const { 
      username, 
      password, 
      farmerId, 
      firstName, 
      middleName, 
      lastName, 
      phoneNumber, 
      email,
      shopDetails 
    } = req.body;

    // 1. Create shop and manager first
    const shopController = require('./shopController');
    const { data: { shop, managerCredentials } } = await shopController.createShop({
      body: {
        name: shopDetails.name,
        location: shopDetails.location,
        managerName: shopDetails.managerName
      }
    }, { 
      status: () => ({ json: (data) => data })
    });

    // 2. Create farmer user account
    const User = require('../models/user');
    const farmerUser = new User({
      username: username.toLowerCase(),
      password: password || Math.random().toString(36).slice(-8), // Generate if not provided
      role: 'farmer'
    });
    await farmerUser.save();

    // 3. Create farmer profile
    const farmer = new Farmer({
      userId: farmerUser._id,
      farmerId,
      firstName,
      middleName,
      lastName,
      phoneNumber,
      email,
      shops: [{
        shopId: shop._id,
        status: 'active'
      }],
      registeredBy: req.user._id
    });
    await farmer.save();

    // 4. Add farmer to shop's farmers array
    shop.farmers.push({
      farmerId: farmer._id,
      status: 'active'
    });
    await shop.save();

    res.status(201).json({
      success: true,
      data: {
        farmer,
        shop,
        credentials: {
          farmer: {
            username: farmerUser.username,
            password: password || farmerUser.password // Only if auto-generated
          },
          manager: managerCredentials
        }
      }
    });
  } catch (err) {
    console.error('Register farmer error:', err);
    res.status(500).json({ success: false, message: 'Failed to register farmer' });
  }
};