/**
 * Test script to debug shopkeeper registration
 */

const http = require('http');

function testRegistration() {
  const loginData = JSON.stringify({
    username: 'admin',
    password: 'adminpass'
  });

  // First, login
  const loginReq = http.request({
    hostname: 'localhost',
    port: 5011,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': loginData.length
    }
  }, (res) => {
    let loginBody = '';
    res.on('data', chunk => loginBody += chunk);
    res.on('end', () => {
      try {
        const loginResponse = JSON.parse(loginBody);
        const token = loginResponse.data.token;
        console.log('✅ Login successful, token:', token.substring(0, 20) + '...');
        
        // Create a shop
        const shopData = JSON.stringify({
          name: 'TestShop',
          location: 'TestLoc'
        });
        
        const shopReq = http.request({
          hostname: 'localhost',
          port: 5011,
          path: '/api/shops',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Content-Length': shopData.length
          }
        }, (res) => {
          let shopBody = '';
          res.on('data', chunk => shopBody += chunk);
          res.on('end', () => {
            try {
              const shopResponse = JSON.parse(shopBody);
              const shopId = shopResponse.data.shop._id;
              console.log('✅ Shop created, ID:', shopId);
              
              // Now register shopkeeper
              const regData = JSON.stringify({
                name: 'John Doe',
                telephone: '0712345678',
                idNumber: '12345678',
                shopId: shopId,
                username: 'johndoe',
                password: 'TestPass123!',
                notificationMethod: 'sms'
              });
              
              console.log('\n📝 Registering shopkeeper with data:', regData);
              
              const regReq = http.request({
                hostname: 'localhost',
                port: 5011,
                path: '/api/auth/register-manager',
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                  'Content-Length': regData.length
                }
              }, (res) => {
                let regBody = '';
                res.on('data', chunk => regBody += chunk);
                res.on('end', () => {
                  console.log('\n📤 Server Response Status:', res.statusCode);
                  console.log('📤 Server Response Body:', regBody);
                  try {
                    const regResponse = JSON.parse(regBody);
                    if (regResponse.success) {
                      console.log('\n✅ Shopkeeper registered successfully!');
                      console.log('Generated credentials:', regResponse.data);
                    } else {
                      console.log('\n❌ Registration failed:', regResponse.message);
                    }
                  } catch (e) {
                    console.log('❌ Failed to parse response:', e.message);
                  }
                  process.exit(0);
                });
              });
              
              regReq.on('error', (err) => {
                console.error('❌ Request error:', err.message);
                process.exit(1);
              });
              
              regReq.write(regData);
              regReq.end();
            } catch (e) {
              console.error('❌ Failed to parse shop response:', e.message);
              process.exit(1);
            }
          });
        });
        
        shopReq.on('error', (err) => {
          console.error('❌ Request error:', err.message);
          process.exit(1);
        });
        
        shopReq.write(shopData);
        shopReq.end();
      } catch (e) {
        console.error('❌ Failed to parse login response:', e.message);
        process.exit(1);
      }
    });
  });

  loginReq.on('error', (err) => {
    console.error('❌ Login request error:', err.code, '-', err.message);
    console.error('Full error:', err);
    process.exit(1);
  });

  loginReq.write(loginData);
  loginReq.end();
}

testRegistration();
