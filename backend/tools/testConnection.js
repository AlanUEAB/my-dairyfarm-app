const axios = require('axios');

async function testConnection() {
  try {
    console.log('Testing server connection...');
    const response = await axios.get('http://localhost:5011/api/test/ping');
    console.log('Server responded:', response.data);
  } catch (err) {
    console.error('Connection test failed:', {
      message: err.message,
      code: err.code,
      response: err.response?.data
    });
  }
}

testConnection();