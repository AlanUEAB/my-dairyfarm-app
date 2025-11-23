// Test the dropdown endpoint via API
const http = require('http');

async function testAPI() {
  // First, login
  const loginOptions = {
    hostname: 'localhost',
    port: 5011,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };

  return new Promise((resolve, reject) => {
    const loginReq = http.request(loginOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const token = parsed.data.token;
          console.log('✓ Logged in');
          
          // Now test dropdown
          const dropdownOptions = {
            hostname: 'localhost',
            port: 5011,
            path: '/api/shops/dropdown/all',
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          };

          const dropdownReq = http.request(dropdownOptions, (res2) => {
            let data2 = '';
            res2.on('data', chunk => data2 += chunk);
            res2.on('end', () => {
              try {
                const dropdown = JSON.parse(data2);
                console.log(`✓ Dropdown returned ${dropdown.data.length} shops:`);
                dropdown.data.forEach(shop => {
                  console.log(`  - ${shop.name} (${shop.location})`);
                });
                resolve();
              } catch (e) {
                console.error('Parse error:', e.message);
                reject(e);
              }
            });
          });

          dropdownReq.on('error', reject);
          dropdownReq.end();
        } catch (e) {
          console.error('Login parse error:', e.message);
          reject(e);
        }
      });
    });

    loginReq.on('error', reject);
    loginReq.write(JSON.stringify({
      username: 'admin',
      password: 'adminpass'
    }));
    loginReq.end();
  });
}

testAPI().then(() => {
  console.log('\n✓ Test passed!');
  process.exit(0);
}).catch(err => {
  console.error('✗ Test failed:', err.message);
  process.exit(1);
});
