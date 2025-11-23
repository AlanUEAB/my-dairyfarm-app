const axios = require('axios');

const API_URL = 'http://localhost:5011'; // Match your backend port

async function testManagerRegistration() {
  try {
    // 1. First, log in as admin to get admin token
    console.log('\n1. Logging in as admin...');
    const loginRes = await axios.post(`${API_URL}/api/auth/login`, {
      username: 'admin',
      password: 'adminpass'  // This matches our seed data
    });

    if (!loginRes.data.success || !loginRes.data.data.token) {
      throw new Error('Admin login failed: ' + JSON.stringify(loginRes.data));
    }
    
    const adminToken = loginRes.data.data.token;
    console.log('✓ Admin login successful');

    // 2. Get list of shops to find one to assign
    console.log('\n2. Fetching available shops...');
    const shopsRes = await axios.get(`${API_URL}/api/shops`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    if (!shopsRes.data.success || !shopsRes.data.data?.length) {
      throw new Error('No shops found. Please create a shop first.');
    }

    const shopId = shopsRes.data.data[0]._id;
    console.log(`✓ Found shop to assign: ${shopId}`);

    // 3. Test manager registration
    console.log('\n3. Testing manager registration...');

    // Test Case 1: Valid registration
    console.log('\nTest Case 1: Valid registration');
    const validManager = {
      name: 'John Test Manager',
      username: 'testmanager' + Date.now(),
      password: 'Test123!@#',
      email: `test.manager${Date.now()}@example.com`,
      telephone: '0712345678',
      idNumber: '12345678',
      shop: shopId
    };

    const validRes = await axios.post(`${API_URL}/api/auth/register-manager`, validManager, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('Response:', validRes.data);
    console.log('✓ Valid registration test passed');

    // Test Case 2: Invalid phone format
    console.log('\nTest Case 2: Invalid phone format');
    try {
      const invalidPhone = { ...validManager, 
        username: 'testmanager2' + Date.now(),
        telephone: '1234567890' 
      };
      await axios.post(`${API_URL}/api/auth/register-manager`, invalidPhone, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('✗ Should have rejected invalid phone');
    } catch (err) {
      if (err.response?.data.message.includes('telephone')) {
        console.log('✓ Correctly rejected invalid phone format');
      } else throw err;
    }

    // Test Case 3: Invalid ID (non-numeric)
    console.log('\nTest Case 3: Invalid ID format');
    try {
      const invalidId = { ...validManager,
        username: 'testmanager3' + Date.now(),
        idNumber: 'ABC123'
      };
      await axios.post(`${API_URL}/api/auth/register-manager`, invalidId, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('✗ Should have rejected non-numeric ID');
    } catch (err) {
      if (err.response?.data.message.includes('digit')) {
        console.log('✓ Correctly rejected non-numeric ID');
      } else throw err;
    }

    // Test Case 4: Invalid email
    console.log('\nTest Case 4: Invalid email');
    try {
      const invalidEmail = { ...validManager,
        username: 'testmanager4' + Date.now(),
        email: 'notanemail'
      };
      await axios.post(`${API_URL}/api/auth/register-manager`, invalidEmail, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('✗ Should have rejected invalid email');
    } catch (err) {
      if (err.response?.data.message.includes('email')) {
        console.log('✓ Correctly rejected invalid email format');
      } else throw err;
    }

    // Test Case 5: Missing required field
    console.log('\nTest Case 5: Missing required field');
    try {
      const { name, ...missingField } = validManager;
      await axios.post(`${API_URL}/api/auth/register-manager`, missingField, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('✗ Should have rejected missing name');
    } catch (err) {
      if (err.response?.data.message.includes('required')) {
        console.log('✓ Correctly rejected missing required field');
      } else throw err;
    }

    console.log('\nAll tests completed! ✓');

  } catch (err) {
    console.error('\nTest failed with error:', {
      message: err.message,
      response: {
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data
      },
      request: {
        method: err.config?.method,
        url: err.config?.url,
        data: err.config?.data
      }
    });
    process.exit(1);
  }
}

// Run the tests
testManagerRegistration();
