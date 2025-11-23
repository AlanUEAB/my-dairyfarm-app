const http = require('http');

function test() {
  const options = {
    hostname: 'localhost',
    port: 5011,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    timeout: 5000
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const json = JSON.parse(data);
        const token = json.data.token;
        console.log('✓ Login OK, token:', token.substring(0, 20) + '...');
        
        // Test dropdown endpoint
        const opts2 = {
          hostname: 'localhost',
          port: 5011,
          path: '/api/shops/dropdown/all',
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}` },
          timeout: 5000
        };
        
        const req2 = http.request(opts2, (res2) => {
          let data2 = '';
          res2.on('data', chunk => data2 += chunk);
          res2.on('end', () => {
            console.log('✓ Dropdown response:', data2.substring(0, 200));
            process.exit(0);
          });
        });
        req2.on('error', e => {
          console.error('Dropdown error:', e.message);
          process.exit(1);
        });
        req2.end();
      } catch (e) {
        console.error('Login parse error:', e.message);
        process.exit(1);
      }
    });
  });

  req.on('error', e => {
    console.error('Login error:', e.message);
    process.exit(1);
  });

  req.write(JSON.stringify({ username: 'admin', password: 'adminpass' }));
  req.end();
}

test();
