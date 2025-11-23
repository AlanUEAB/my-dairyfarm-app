const http = require('http');

function makeRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5011,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function test() {
  try {
    console.log('Testing registration with three-part names...\n');
    
    console.log('1. Login...');
    const loginRes = await makeRequest('/api/auth/login', 'POST', {
      username: 'admin',
      password: 'adminpass'
    });
    if (!loginRes.data || !loginRes.data.token) {
      throw new Error('Login failed: ' + JSON.stringify(loginRes));
    }
    const token = loginRes.data.token;
    console.log('✓ Logged in\n');
    
    console.log('2. Create shop...');
    const shopRes = await makeRequest('/api/shops', 'POST', {
      name: 'Test Dairy',
      location: 'Nairobi'
    });
    if (!shopRes.data || !shopRes.data.shop) {
      throw new Error('Shop creation failed: ' + JSON.stringify(shopRes));
    }
    const shopId = shopRes.data.shop._id;
    console.log(`✓ Shop created: ${shopId}\n`);
    
    console.log('3. Register shopkeeper with firstName, middleName, lastName...');
    const regRes = await makeRequest('/api/auth/register-manager', 'POST', {
      firstName: 'John',
      middleName: 'David',
      lastName: 'Smith',
      telephone: '0712345678',
      idNumber: '12345678',
      shopId: shopId,
      username: 'johndsmith',
      password: 'TestPass123!',
      notificationMethod: 'sms'
    });
    
    console.log('\nResponse:', JSON.stringify(regRes, null, 2));
    
    if (regRes.success) {
      console.log('\n✅ SUCCESS: Shopkeeper registered with three-part name!');
      if (regRes.data && regRes.data.user) {
        const user = regRes.data.user;
        console.log(`   First Name: ${user.firstName}`);
        console.log(`   Middle Name: ${user.middleName}`);
        console.log(`   Last Name: ${user.lastName}`);
        console.log(`   Full Name (from name field): ${user.name}`);
      }
    } else {
      console.log('\n❌ Registration failed:', regRes.message);
    }
    
  } catch (err) {
    console.error('\n❌ Error:', err.message);
  }
  process.exit(0);
}

test();
