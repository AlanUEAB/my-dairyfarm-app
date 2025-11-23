const axios = require('axios');

const BASE_URL = 'http://localhost:5011/api';

async function testReportsEndpoints() {
  try {
    console.log('🧪 Testing Reports Endpoints\n');

    // Step 1: Login as admin (manager)
    console.log('📝 Step 1: Logging in as admin (manager role)...');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'adminpass'
    });
    
    if (!loginRes.data.success) {
      console.error('❌ Login failed:', loginRes.data.message);
      return;
    }
    
    const token = loginRes.data.data.token;
    const user = loginRes.data.data.user;
    console.log(`✅ Logged in as: ${user.name} (Role: ${user.role})`);
    console.log(`   Token: ${token.substring(0, 20)}...`);

    const headers = { Authorization: `Bearer ${token}` };

    // Step 2: Test /reports/milk endpoint
    console.log('\n📊 Step 2: Testing /reports/milk endpoint...');
    try {
      const milkRes = await axios.get(`${BASE_URL}/reports/milk?from=2023-01-01&to=2025-12-31`, { headers });
      console.log(`✅ /reports/milk returned ${milkRes.data.length} records`);
      if (milkRes.data.length > 0) {
        console.log('   Sample record:', JSON.stringify(milkRes.data[0], null, 2));
      } else {
        console.log('   ⚠️  No milk records found in date range');
      }
    } catch (err) {
      console.error('❌ /reports/milk error:', err.response?.data || err.message);
    }

    // Step 3: Test /reports/payments endpoint
    console.log('\n💰 Step 3: Testing /reports/payments endpoint...');
    try {
      const paymentsRes = await axios.get(`${BASE_URL}/reports/payments?from=2023-01-01&to=2025-12-31`, { headers });
      console.log(`✅ /reports/payments returned ${paymentsRes.data.length} records`);
      if (paymentsRes.data.length > 0) {
        console.log('   Sample record:', JSON.stringify(paymentsRes.data[0], null, 2));
      } else {
        console.log('   ⚠️  No payment records found in date range');
      }
    } catch (err) {
      console.error('❌ /reports/payments error:', err.response?.data || err.message);
    }

    // Step 4: Test /reports/users endpoint
    console.log('\n👥 Step 4: Testing /reports/users endpoint...');
    try {
      const usersRes = await axios.get(`${BASE_URL}/reports/users?from=2023-01-01&to=2025-12-31`, { headers });
      console.log(`✅ /reports/users returned ${usersRes.data.length} records`);
      if (usersRes.data.length > 0) {
        console.log('   Sample record:', JSON.stringify(usersRes.data[0], null, 2));
      } else {
        console.log('   ⚠️  No user records found in date range');
      }
    } catch (err) {
      console.error('❌ /reports/users error:', err.response?.data || err.message);
    }

    // Step 5: Test /shops/search/shopkeepers endpoint
    console.log('\n🔍 Step 5: Testing /shops/search/shopkeepers endpoint...');
    try {
      const shopkeepersRes = await axios.get(`${BASE_URL}/shops/search/shopkeepers?q=shop`, { headers });
      console.log(`✅ /shops/search/shopkeepers returned ${shopkeepersRes.data.length} results`);
      if (shopkeepersRes.data.length > 0) {
        console.log('   Sample record:', JSON.stringify(shopkeepersRes.data[0], null, 2));
      } else {
        console.log('   ⚠️  No shopkeepers found matching "shop"');
      }
    } catch (err) {
      console.error('❌ /shops/search/shopkeepers error:', err.response?.data || err.message);
    }

    // Step 6: Test /shops/search/shops endpoint
    console.log('\n🏪 Step 6: Testing /shops/search/shops endpoint...');
    try {
      const shopsRes = await axios.get(`${BASE_URL}/shops/search/shops?q=dairy`, { headers });
      console.log(`✅ /shops/search/shops returned ${shopsRes.data.length} results`);
      if (shopsRes.data.length > 0) {
        console.log('   Sample record:', JSON.stringify(shopsRes.data[0], null, 2));
      } else {
        console.log('   ⚠️  No shops found matching "dairy"');
      }
    } catch (err) {
      console.error('❌ /shops/search/shops error:', err.response?.data || err.message);
    }

    // Step 7: Test /farmers/search endpoint (existing endpoint)
    console.log('\n👨‍🌾 Step 7: Testing /farmers/search endpoint (existing)...');
    try {
      const farmersRes = await axios.get(`${BASE_URL}/farmers/search?q=farm`, { headers });
      console.log(`✅ /farmers/search returned ${farmersRes.data.length} results`);
      if (farmersRes.data.length > 0) {
        console.log('   Sample record:', JSON.stringify(farmersRes.data[0], null, 2));
      } else {
        console.log('   ⚠️  No farmers found matching "farm"');
      }
    } catch (err) {
      console.error('❌ /farmers/search error:', err.response?.data || err.message);
    }

    console.log('\n✅ All endpoint tests completed!');
  } catch (err) {
    console.error('❌ Test error:', err.message);
    if (err.response) {
      console.error('Response:', err.response.data);
    }
  }
}

testReportsEndpoints();
