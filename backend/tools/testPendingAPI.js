// Test pending endpoint for shopkeeper
const axios = require('axios');

async function run() {
  try {
    const login = await axios.post('http://localhost:5011/api/auth/login', { username: 'admin', password: 'adminpass' });
    const token = login.data.data.token;
    console.log('Logged in, token length:', token ? token.length : 'none');

    const res = await axios.get('http://localhost:5011/api/milks/pending', { headers: { Authorization: `Bearer ${token}` } });
    console.log('Pending summaries count:', res.data.count);
    console.log(JSON.stringify(res.data.data, null, 2));
  } catch (err) {
    console.error('Error:', err.response ? err.response.data : err.message);
    process.exit(1);
  }
}

run();
