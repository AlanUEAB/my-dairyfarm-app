// Change password for authenticated users (farmer, shopkeeper, manager)
exports.changePassword = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { oldPassword, newPassword, confirmPassword } = req.body;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!oldPassword || !newPassword || !confirmPassword)
      return res.status(400).json({ success: false, message: 'All password fields are required.' });
    if (newPassword !== confirmPassword)
      return res.status(400).json({ success: false, message: 'New password and confirmation do not match.' });

    const user = await require('../models/user').findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    const valid = await user.checkPassword(oldPassword);
    if (!valid) return res.status(400).json({ success: false, message: 'Old password is incorrect.' });

    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    console.error('changePassword error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// Register a manager (creates User record and links to Shop)
exports.registerManager = async (req, res) => {
  try {
    // Debug: log incoming request body to help diagnose missing fields
    console.log('registerManager incoming body:', req.body);
    const raw = req.body || {};

    // Accept multiple possible field names from different frontends and normalize
    const firstName = raw.firstName || raw.first_name || '';
    const middleName = raw.middleName || raw.middle_name || '';
    const lastName = raw.lastName || raw.last_name || '';
    const username = raw.username || raw.userName || '';
    const password = raw.password || raw.pass || '';
    const email = raw.email || raw.emailAddress || '';
    const telephone = raw.telephone || raw.phone || raw.msisdn || '';
    const idNumber = raw.idNumber || raw.id_number || raw.id || '';
    let shop = raw.shop || raw.shopId || raw.shop_id || '';
    const notificationMethod = raw.notificationMethod || raw.notification || raw.notify || '';

    // If shop was sent as an object, extract an id (not used for manager self-registration)
    if (shop && typeof shop === 'object') {
      shop = shop._id || shop.id || shop.shopId || shop.shop_id || '';
    }

    // Accept either `name` (full name) or firstName/lastName fields. If `name` provided, split into parts.
    let resolvedFirst = firstName;
    let resolvedMiddle = middleName;
    let resolvedLast = lastName;
    if ((!resolvedFirst || !resolvedLast) && raw.name) {
      const parts = raw.name.trim().split(/\s+/).filter(Boolean);
      resolvedFirst = parts[0] || resolvedFirst || '';
      resolvedLast = parts.length > 1 ? parts.slice(-1)[0] : resolvedLast || '';
      resolvedMiddle = parts.length > 2 ? parts.slice(1, -1).join(' ') : resolvedMiddle || '';
    }

    // Basic required fields for manager account creation: first name, username, password
    if (!resolvedFirst || !username || !password) {
      console.error('registerManager validation failed:', { firstName: !!resolvedFirst, username: !!username, password: !!password });
      return res.status(400).json({ success: false, message: 'Missing required fields (name, username and password are required)' });
    }

    // If client sent confirmPassword, validate it matches password
    if (raw.confirmPassword && raw.confirmPassword !== password) {
      return res.status(400).json({ success: false, message: 'Password confirmation does not match' });
    }

    // Basic email validation only if provided
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    // Check if username is unique
    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Username already exists' });
    }

    // Create manager user (self-registered)
    const user = new User({
      firstName: resolvedFirst,
      middleName: resolvedMiddle || '',
      lastName: resolvedLast || '',
      username: username.toLowerCase(),
      password,
      email: email ? email.toLowerCase() : undefined,
      role: 'manager'
    });
    await user.save();

    // Attempt to notify via email if an email address was provided and email is configured
    const notifications = {
      attemptedEmail: false,
      emailSent: false
    };
    if (email) {
      notifications.attemptedEmail = true;
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        try {
          const nodemailer = require('nodemailer');
          const transporter = nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || 'gmail',
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
          });

          const fullName = [firstName, middleName, lastName].filter(n => n && n.trim()).join(' ');
          const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Your Manager Account Credentials',
            text: `Hello ${fullName},\\n\\nYour manager account has been created successfully.\\n\\nUsername: ${username}\\nPassword: ${password}\\n\\nPlease login at ${process.env.FRONTEND_URL || 'http://localhost:3000'} and change your password.\\n\\nRegards,\\nDairyFarm Team`
          };

          await transporter.sendMail(mailOptions);
          notifications.emailSent = true;
        } catch (emailErr) {
          console.warn('Failed to send manager credentials via email:', emailErr?.message);
        }
      }
    }

    res.status(201).json({
      success: true,
      data: {
        user,
        shop,
        credentials: { username, password },
        notifications
      }
    });
  } catch (err) {
    console.error('registerManager error:', {
      message: err.message,
      code: err.code,
      stack: err.stack
    });
    const errorMessage = err.code === 11000 ? `Field already exists: ${Object.keys(err.keyValue || {}).join(', ')}` : err.message || 'Server error';
    res.status(500).json({ success: false, message: `Failed to register shopkeeper: ${errorMessage}` });
  }
};
const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../models/user');
const Farmer = require('../models/farmer');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30d';

// Simple login for demo (no JWT)
exports.login = async (req, res) => {
  try {
    // Debug logging to help diagnose client/network issues (can be removed later)
    console.log('auth/login incoming', { headers: req.headers, body: req.body });
    const { username, password } = req.body;
    if (!username || !password) {
      console.log('Login failed: missing username or password');
      return res.status(400).json({ success: false, message: 'username and password required' });
    }

    console.log('Looking for user:', username.toLowerCase());
    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      console.log('Login failed: user not found');
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    console.log('User found, checking password...');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const valid = await user.checkPassword(password);
    if (!valid) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    // Create token payload with necessary user data
    const payload = {
      id: user._id,
      username: user.username,
      role: user.role,
      shopId: user.shopId
    };

    // Generate token with expiration
    const token = jwt.sign(payload, JWT_SECRET, { 
      expiresIn: JWT_EXPIRES_IN,
      algorithm: 'HS256'
    });

    // Enrich user object with name and shop name when available so dashboards can show it
    let shopName = '';
    try {
      if (user.shopId) {
        const { Shop } = require('../models/shop');
        const shop = await Shop.findById(user.shopId).select('name');
        if (shop) shopName = shop.name;
      }
    } catch (e) {
      console.warn('Could not load shop name for login response:', e?.message);
    }

    // Send response with consistent format
    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          firstName: user.firstName || '',
          middleName: user.middleName || '',
          lastName: user.lastName || '',
          name: user.name || '',
          role: user.role,
          shopId: user.shopId,
          shopName
        }
      }
    });
  } catch (err) {
    console.error('login error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Register a farmer: create a pending registration which an admin must approve
exports.registerFarmer = async (req, res) => {
  try {
    // Manager submits farmer details; managers should create and approve farmers immediately.
    const { shopId, farmerId, firstName, middleName, lastName, phoneNumber, pricePerLiter, email, shop, paymentMethod, mpesaNumber, bankAccountNumber, notifyBySms } = req.body;

    if (!farmerId || !firstName || !lastName || !phoneNumber || !pricePerLiter) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    // Check if farmer with this ID already exists
    const existingFarmer = await Farmer.findOne({ farmerId });
    if (existingFarmer) {
      return res.status(400).json({ success: false, message: `Farmer with ID ${farmerId} already exists` });
    }

    // Check if phone number already exists
    const existingPhone = await Farmer.findOne({ phoneNumber });
    if (existingPhone) {
      return res.status(400).json({ success: false, message: 'This phone number is already registered' });
    }

    // Validate that pricePerLiter is a valid number
    const price = parseFloat(pricePerLiter);
    if (isNaN(price) || price < 0) {
      return res.status(400).json({ success: false, message: 'Price per liter must be a valid positive number' });
    }

    // Validate payment method if provided
    const allowed = ['cash','mpesa','bank'];
    const chosen = (paymentMethod || 'cash').toLowerCase();
    if (!allowed.includes(chosen)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method' });
    }
    if (chosen === 'mpesa' && !mpesaNumber) {
      return res.status(400).json({ success: false, message: 'MPESA number required for mpesa payments' });
    }
    if (chosen === 'bank' && !bankAccountNumber) {
      return res.status(400).json({ success: false, message: 'Bank account number required for bank payments' });
    }

    const { USER_ROLES } = require('../utils/constants');
    const { Shop } = require('../models/shop');

    // If requester is a manager, create the user + farmer immediately and attach to shop
    if (req.user && req.user.role === USER_ROLES.MANAGER) {
      // Generate a username and password for the farmer
      const base = (`${firstName}${lastName}`.toLowerCase().replace(/[^a-z0-9]/g, '')).substring(0, 10) || `farmer${Date.now()}`;
      let username = base;
      let suffix = 0;
      while (await User.findOne({ username })) {
        suffix += 1;
        username = `${base}${suffix}`;
      }
      const password = Math.random().toString(36).slice(-8);

      // Create User for farmer
      const farmerUser = new User({
        firstName,
        middleName: middleName || '',
        lastName,
        username,
        password,
        email: email ? email.toLowerCase() : undefined,
        telephone: phoneNumber,
        role: USER_ROLES.FARMER,
        createdBy: req.user._id
      });
      await farmerUser.save();

      // Default collectionTimes to morning if not provided (schema requires at least one)
      const collectionTimes = (req.body.collectionTimes && req.body.collectionTimes.length) ? req.body.collectionTimes : ['morning'];

      // Create Farmer profile
      const farmer = new Farmer({
        userId: farmerUser._id,
        farmerId,
        firstName,
        middleName: middleName || '',
        lastName,
        phoneNumber,
        email: email || undefined,
        shops: (shopId ? [{ shopId, status: 'active' }] : []),
        registeredBy: req.user._id,
        collectionTimes,
        pricePerLiter: price,
        paymentMethod: chosen,
        mpesaNumber: mpesaNumber || undefined,
        bankAccountNumber: bankAccountNumber || undefined,
        notifyBySms: !!notifyBySms
      });
      await farmer.save();

      // If shopId provided, add farmer to shop's farmers array
      if (shopId) {
        const shopDoc = await Shop.findById(shopId);
        if (shopDoc) {
          shopDoc.farmers = shopDoc.farmers || [];
          shopDoc.farmers.push({ farmerId: farmer._id, status: 'active' });
          await shopDoc.save();
        }
      }

      return res.status(201).json({
        success: true,
        data: {
          farmer,
          credentials: {
            username: farmerUser.username,
            password // Return plain password here so manager can relay to farmer
          }
        },
        message: 'Farmer registered and approved successfully'
      });
    }

    // Non-manager flow: save registration for admin approval (legacy behavior)
    const FarmerRegistration = require('../models/farmerRegistration');
    const reg = new FarmerRegistration({
      managerId: req.user ? req.user._id : undefined,
      farmerId,
      firstName,
      middleName: middleName || '',
      lastName,
      phoneNumber,
      email: email || undefined,
      shopId: shopId || undefined,
      shopDetails: shop || undefined,
      collectionTimes: req.body.collectionTimes || [],
      pricePerLiter: price,
      paymentMethod: chosen,
      mpesaNumber: mpesaNumber || undefined,
      bankAccountNumber: bankAccountNumber || undefined,
      notifyBySms: !!notifyBySms
    });
    await reg.save();

    res.status(201).json({ success: true, data: { registrationId: reg._id, message: 'Registration submitted for admin approval' } });
  } catch (err) {
    console.error('registerFarmer error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Delete manager's own account (authenticated managers only)
exports.deleteAccount = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const userId = req.user._id;
    const userRole = req.user.role;

    // Only managers can delete their own accounts
    if (userRole !== 'manager') {
      return res.status(403).json({ success: false, message: 'Only managers can delete their accounts' });
    }

    // Find and delete the user
    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    console.log(`Manager account deleted: ${user.username} (${userId})`);

    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err) {
    console.error('deleteAccount error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
