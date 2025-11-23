const mongoose = require('mongoose');
require('dotenv').config();
const User = require('../models/user');
const { connectDB } = require('../config/db');

async function run(){
  await connectDB();
  const user = await User.findOne({ username: 'admin' }).lean();
  console.log('User record (lean):', user);
  // load full document to call methods
  const userDoc = await User.findOne({ username: 'admin' });
  if(userDoc){
    const ok = await userDoc.checkPassword('adminpass');
    console.log('checkPassword(adminpass) ->', ok);
  }
  process.exit(0);
}

run().catch(err=>{ console.error(err); process.exit(1); });