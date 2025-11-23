const axios = require('axios');

(async function(){
  try{
    const res = await axios.post('http://localhost:5011/api/auth/login', {
      username: 'manager1',
      password: 'password123'
    }, { timeout: 5000 });
    console.log('STATUS', res.status);
    console.log('DATA', JSON.stringify(res.data, null, 2));
  }catch(err){
    if(err.response){
      console.error('RESPONSE STATUS', err.response.status);
      console.error('RESPONSE DATA', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error('ERROR', err.message);
    }
    process.exit(1);
  }
})();
