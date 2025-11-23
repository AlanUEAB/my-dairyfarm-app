const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5011,
  path: '/',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  console.log('STATUS', res.statusCode);
  res.setEncoding('utf8');
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    console.log('BODY', body);
    process.exit(0);
  });
});

req.on('error', (err) => {
  console.error('ERROR', err.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('TIMEOUT');
  req.abort();
});

req.end();
