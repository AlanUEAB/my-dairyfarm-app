const axios = require('axios');

async function test() {
  try {
    const baseURL = 'http://localhost:5011';
    
    console.log('1. Testing login...');
    const loginRes = await axios.post(`${baseURL}/api/auth/login`, {
      username: 'admin',
      password: 'adminpass'
    });
    const token = loginRes.data.data.token;
    console.log('✓ Login successful');
    
    console.log('\n2. Creating shop...');
    const shopRes = await axios.post(`${baseURL}/api/shops`, {
      name: 'John Dairy Shop',
      location: 'Nairobi'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const shopId = shopRes.data.data.shop._id;
    console.log('✓ Shop created:', shopId);
    
    console.log('\n3. Registering shopkeeper with three-part name...');
    const regRes = await axios.post(`${baseURL}/api/auth/register-manager`, {
      firstName: 'John',
      middleName: 'David',
      lastName: 'Smith',
      telephone: '0712345678',
      idNumber: '12345678',
      shopId: shopId,
      username: 'johndsmith',
      password: 'Pass123!@',
      notificationMethod: 'sms'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✓ Shopkeeper registered successfully!');
    console.log('\nResponse:', JSON.stringify(regRes.data, null, 2));
    
    // Verify the user was created with correct name fields
    if (regRes.data.data.user) {
      const user = regRes.data.data.user;
      console.log('\n✓ User Details:');
      console.log(`  First Name: ${user.firstName}`);
      console.log(`  Middle Name: ${user.middleName}`);
      console.log(`  Last Name: ${user.lastName}`);
      console.log(`  Full Name (virtual): ${user.name}`);
    }
    
  } catch (err) {
    console.error('❌ Error:', err.response?.data || err.message);
    if (err.message) console.error('Message:', err.message);
    if (err.code) console.error('Code:', err.code);
  }
  process.exit(0);
}

test();
