const axios = require('axios');

const API_URL = 'http://localhost:5011';

async function testManagerFarmerFlow() {
  try {
    // Step 1: Admin Login
    console.log('\n1. Logging in as admin...');
    const adminLoginRes = await axios.post(`${API_URL}/api/auth/login`, {
      username: 'admin',
      password: 'adminpass'
    });

    if (!adminLoginRes.data.success) {
      throw new Error('Admin login failed: ' + JSON.stringify(adminLoginRes.data));
    }
    const adminToken = adminLoginRes.data.data.token;
    console.log('✓ Admin login successful');

    // Step 2: Create a new shop
    console.log('\n2. Creating a new shop...');
    const newShop = {
      name: 'Westlands Dairy Shop',
      location: 'Westlands, Nairobi',
      managerName: 'Alice Manager'
    };

    const shopRes = await axios.post(`${API_URL}/api/shops/shops`, newShop, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    if (!shopRes.data.success) {
      throw new Error('Shop creation failed: ' + JSON.stringify(shopRes.data));
    }
    const shopId = shopRes.data.data.shop._id;
    console.log('✓ Shop created successfully:', shopRes.data.data.shop.name);

    // Step 3: Register a new manager for the shop
    console.log('\n3. Registering a new manager...');
    const newManager = {
      name: 'Alice Manager',
      username: 'alice_manager_' + Date.now(),  // Ensure unique username
      password: 'Manager123!@#',
      email: 'alice.manager@example.com',
      telephone: '0712345678',
      idNumber: '23456789',
      shop: shopId
    };

    const managerRes = await axios.post(`${API_URL}/api/auth/register-manager`, newManager, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    if (!managerRes.data.success) {
      throw new Error('Manager registration failed: ' + JSON.stringify(managerRes.data));
    }
    console.log('✓ Manager registered successfully');

    // Step 4: Login as the new manager
    console.log('\n4. Logging in as new manager...');
    const managerLoginRes = await axios.post(`${API_URL}/api/auth/login`, {
      username: newManager.username,
      password: newManager.password
    });

    if (!managerLoginRes.data.success) {
      throw new Error('Manager login failed: ' + JSON.stringify(managerLoginRes.data));
    }
    const managerToken = managerLoginRes.data.data.token;
    console.log('✓ Manager login successful');

    // Step 5: Register a new farmer
    console.log('\n5. Registering a new farmer...');
    const newFarmer = {
      username: 'john_farmer_' + Date.now(),  // Ensure unique username
      password: 'Farmer123!@#',
      shopId: shopId,
      farmerId: 'F' + Date.now(),  // Ensure unique farmerId
      firstName: 'John',
      middleName: 'K',
      lastName: 'Farmer',
      name: 'John K Farmer',  // Required for User model
      phoneNumber: '0722345678',
      email: 'john.farmer@example.com',
      milkingSchedule: ['morning', 'evening'],
      pricePerLiter: 55,
      shops: [{
        shopId: shopId,
        status: 'active'
      }]
    };

    const farmerRes = await axios.post(`${API_URL}/api/auth/register-farmer`, newFarmer, {
      headers: { Authorization: `Bearer ${managerToken}` }
    });

    if (!farmerRes.data.success) {
      throw new Error('Farmer registration failed: ' + JSON.stringify(farmerRes.data));
    }
    console.log('✓ Farmer registered successfully');

    // Print final status
    console.log('\nEnd-to-end flow completed successfully! ✓');
    console.log('\nCreated entities:');
    console.log('Shop:', {
      name: newShop.name,
      location: newShop.location,
      id: shopId
    });
    console.log('Manager:', {
      name: newManager.name,
      username: newManager.username,
      email: newManager.email
    });
    console.log('Farmer:', {
      name: `${newFarmer.firstName} ${newFarmer.lastName}`,
      farmerId: newFarmer.farmerId,
      username: newFarmer.username
    });

  } catch (err) {
    console.error('\nTest failed with error:', {
      message: err.message,
      response: {
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data
      }
    });
    process.exit(1);
  }
}

// Run the test
testManagerFarmerFlow();