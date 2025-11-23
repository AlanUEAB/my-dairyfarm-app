const http = require('http');

function makeRequest(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5011,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      },
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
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
    console.log('=== Manager Reply Test ===\n');
    
    // 1. Farmer login
    console.log('1. Farmer Login...');
    const farmerLogin = await makeRequest('/api/auth/login', 'POST', {
      username: 'farmer_user',
      password: 'farmerpass'
    });
    const farmerToken = farmerLogin.data?.data?.token;
    if (!farmerToken) {
      console.log('❌ Farmer login failed');
      console.log(farmerLogin);
      return;
    }
    console.log('✓ Farmer logged in\n');

    // 2. Create suggestion to manager
    console.log('2. Farmer creates suggestion to manager...');
    const createRes = await makeRequest('/api/suggestions', 'POST', {
      message: 'Please increase milk price',
      target: 'manager'
    }, farmerToken);
    const suggestionId = createRes.data?.data?._id;
    if (!suggestionId) {
      console.log('❌ Create suggestion failed');
      console.log(createRes);
      return;
    }
    console.log(`✓ Suggestion created: ${suggestionId}\n`);

    // 3. Manager login
    console.log('3. Manager Login...');
    const managerLogin = await makeRequest('/api/auth/login', 'POST', {
      username: 'admin',
      password: 'adminpass'
    });
    const managerToken = managerLogin.data?.data?.token;
    if (!managerToken) {
      console.log('❌ Manager login failed');
      console.log(managerLogin);
      return;
    }
    console.log('✓ Manager logged in\n');

    // 4. Manager replies to suggestion
    console.log('4. Manager replies to suggestion...');
    const replyRes = await makeRequest(`/api/suggestions/${suggestionId}`, 'PUT', {
      message: 'We will consider this request',
      status: 'reviewed'
    }, managerToken);
    if (!replyRes.data?.success) {
      console.log('❌ Manager reply failed');
      console.log(replyRes);
      return;
    }
    console.log('✓ Manager replied\n');

    // 5. Farmer checks their suggestions
    console.log('5. Farmer checks their suggestions...');
    const farmerSuggestions = await makeRequest('/api/suggestions/mine', 'GET', null, farmerToken);
    if (!farmerSuggestions.data?.data) {
      console.log('❌ Failed to get farmer suggestions');
      console.log(farmerSuggestions);
      return;
    }

    const suggestion = farmerSuggestions.data.data.find(s => s._id === suggestionId);
    if (!suggestion) {
      console.log('❌ Suggestion not found in farmer list');
      return;
    }

    console.log(`✓ Found suggestion\n`);
    console.log('Suggestion details:');
    console.log(`  - Initial message: "${suggestion.message}"`);
    console.log(`  - Total messages in array: ${suggestion.messages?.length || 0}`);
    
    if (suggestion.messages && suggestion.messages.length > 1) {
      console.log('\n✅ SUCCESS! Farmer can see manager reply:');
      suggestion.messages.forEach((m, i) => {
        console.log(`  Message ${i + 1}: "${m.message}" (from: ${m.role})`);
      });
    } else {
      console.log('\n❌ PROBLEM: Manager reply not visible to farmer');
      console.log('Messages array:', JSON.stringify(suggestion.messages, null, 2));
    }

  } catch (err) {
    console.error('Error:', err.message);
  }
}

test();
