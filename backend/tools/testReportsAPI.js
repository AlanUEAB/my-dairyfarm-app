const axios = require('axios');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

(async () => {
  try {
    const token = jwt.sign({
      id: '691b34a394f13b53696f6d85',
      username: 'admin',
      role: 'manager',
      shopId: null
    }, JWT_SECRET);
    
    console.log('Testing /reports/milk endpoint...');
    const milkRes = await axios.get('http://localhost:5011/api/reports/milk?from=2023-01-01&to=2023-12-31', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('✓ Milk report success. Records found:', milkRes.data.length);
    console.log('First record:', JSON.stringify(milkRes.data[0], null, 2));
    
    console.log('\nTesting /reports/payments endpoint...');
    const paymentRes = await axios.get('http://localhost:5011/api/reports/payments?from=2023-01-01&to=2023-12-31', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('✓ Payments report success. Records found:', paymentRes.data.length);
    if (paymentRes.data[0]) console.log('First record:', JSON.stringify(paymentRes.data[0], null, 2));
    
    console.log('\nTesting /reports/users endpoint...');
    const usersRes = await axios.get('http://localhost:5011/api/reports/users?from=2023-01-01&to=2023-12-31', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('✓ Users report success. Records found:', usersRes.data.length);
    if (usersRes.data[0]) console.log('First record:', JSON.stringify(usersRes.data[0], null, 2));
    
    console.log('\nTesting /shops/search/shopkeepers endpoint...');
    const shopkeepersRes = await axios.get('http://localhost:5011/api/shops/search/shopkeepers?q=shop', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('✓ Shopkeepers search success. Records found:', shopkeepersRes.data.length);
    if (shopkeepersRes.data[0]) console.log('First record:', JSON.stringify(shopkeepersRes.data[0], null, 2));
    
    console.log('\nTesting /shops/search/shops endpoint...');
    const shopsRes = await axios.get('http://localhost:5011/api/shops/search/shops?q=dairy', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('✓ Shops search success. Records found:', shopsRes.data.length);
    if (shopsRes.data[0]) console.log('First record:', JSON.stringify(shopsRes.data[0], null, 2));
    
    console.log('\n✅ All endpoints working!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.response?.status, err.response?.data || err.message);
    process.exit(1);
  }
})();
