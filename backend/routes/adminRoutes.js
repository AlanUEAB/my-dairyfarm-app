const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { USER_ROLES } = require('../utils/constants');
const User = require('../models/user');
const { Shop } = require('../models/shop');
const Payment = require('../models/payment');
const FarmerRegistration = require('../models/farmerRegistration');
const Farmer = require('../models/farmer');
const crypto = require('crypto');

// Get list of users (manager only)
router.get('/users', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    // Populate shop info and return friendly fields for the frontend
    const users = await User.find().select('-password -__v').populate('shopId', 'name').lean();

    const formatted = users.map(u => ({
      _id: u._id,
      username: u.username,
      fullName: [u.firstName, u.middleName, u.lastName].filter(Boolean).join(' '),
      email: u.email || '',
      role: u.role,
      isActive: u.isActive !== false,
      shop: u.shopId ? { _id: u.shopId._id, name: u.shopId.name } : null,
      createdAt: u.createdAt
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Manager get users error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// Delete a user by id (manager only) - soft delete by setting isActive=false
router.delete('/users/:id', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ success: false, message: 'User id is required' });

    // Prevent deleting the initial manager user (optional)
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === USER_ROLES.MANAGER) return res.status(403).json({ success: false, message: 'Cannot delete manager user' });

    user.isActive = false;
    await user.save();
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

// Get list of shops (manager only)
router.get('/shops', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    const shops = await Shop.find().select('-__v').lean();
    res.json({ success: true, data: shops });
  } catch (err) {
    console.error('Manager get shops error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch shops' });
  }
});

// Delete a shop by id (manager only)
router.delete('/shops/:id', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ success: false, message: 'Shop id is required' });

    const shop = await Shop.findById(id);
    if (!shop) return res.status(404).json({ success: false, message: 'Shop not found' });

    await Shop.findByIdAndDelete(id);
    res.json({ success: true, message: 'Shop deleted' });
  } catch (err) {
    console.error('Manager delete shop error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete shop' });
  }
});

module.exports = router;

// --- Farmer registration approvals (manager) ---
// List pending farmer registrations
router.get('/farmer-registrations', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    const regs = await FarmerRegistration.find().populate('managerId', 'username name email telephone').sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: regs });
  } catch (err) {
    console.error('Manager list farmer registrations error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch registrations' });
  }
});

// Approve registration: create User + Farmer and optionally Shop
router.put('/farmer-registrations/:id/approve', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    const { id } = req.params;
    const reg = await FarmerRegistration.findById(id);
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });
    if (reg.status !== 'pending') return res.status(400).json({ success: false, message: 'Registration is not pending' });

    // Generate a unique username for the farmer (manager provides credentials)
    // Base the username on farmerId if present, otherwise use first+last name
    const sanitize = str => (str || '').toString().toLowerCase().replace(/[^a-z0-9]/g, '');
    let base = reg.farmerId ? sanitize(reg.farmerId) : sanitize(`${reg.firstName}${reg.lastName}`);
    if (!base) base = 'farmer';
    let usernameCandidate = base;
    let counter = 0;
    while (await User.findOne({ username: usernameCandidate })) {
      counter += 1;
      usernameCandidate = `${base}${counter}`;
      if (counter > 1000) break; // fail-safe
    }
    const finalUsername = usernameCandidate;

    // Determine shop: use existing shopId or create new shop from shopDetails
    let shopId = reg.shopId;
    if (!shopId && reg.shopDetails && reg.shopDetails.name) {
      const { Shop: ShopModel } = require('../models/shop');
      const newShop = new ShopModel({
        name: reg.shopDetails.name,
        location: reg.shopDetails.location || 'Unknown',
        managerName: reg.shopDetails.managerName || 'Manager'
      });
      await newShop.save();
      shopId = newShop._id;
    }

    // Create user for farmer; generate a secure temporary password
    const generatedPassword = crypto.randomBytes(6).toString('base64url');
    const fullName = `${reg.firstName} ${reg.middleName ? reg.middleName + ' ' : ''}${reg.lastName}`.trim();
    const user = new User({
      username: finalUsername,
      password: generatedPassword,
      role: 'farmer',
      shopId,
      name: fullName
    });
    await user.save();

    // Create farmer profile
    const farmer = new Farmer({
      userId: user._id,
      farmerId: reg.farmerId,
      firstName: reg.firstName,
      middleName: reg.middleName || '',
      lastName: reg.lastName,
      phoneNumber: reg.phoneNumber,
      email: reg.email || undefined,
      paymentMethod: reg.paymentMethod || 'cash',
      mpesaNumber: reg.mpesaNumber || undefined,
      bankAccountNumber: reg.bankAccountNumber || undefined,
      shopId,
      registeredBy: req.user._id,
      milkingSchedule: reg.collectionTimes && reg.collectionTimes.length ? reg.collectionTimes : ['morning'],
      pricePerLiter: reg.pricePerLiter || 0
    });
    await farmer.save();

    // Add farmer to shop farmers array if available
    if (shopId) {
      const { Shop: ShopModel } = require('../models/shop');
      const shop = await ShopModel.findById(shopId);
      if (shop) {
        shop.farmers = shop.farmers || [];
        shop.farmers.push({ farmerId: farmer._id, status: 'active' });
        await shop.save();
      }
    }

    // Update registration
    reg.status = 'approved';
    reg.approvedBy = req.user._id;
    reg.approvedAt = new Date();
    reg.generatedPassword = generatedPassword;
    await reg.save();

    // Try to notify manager (by email) or farmer (by SMS) with the generated credentials.
    // Preference: email the manager if they have an email configured and EMAIL_* env vars are set.
    // If email is not available or sending fails, attempt to SMS the farmer's phone number (reg.phoneNumber)
    // using Twilio when TWILIO_* env vars are configured. This is optional and will not crash if
    // Twilio is not installed or env vars are missing.
    try {
      const manager = await User.findById(reg.managerId);
      let notified = false;

      // Helper: simple Kenya phone normalizer to E.164 for Twilio (+2547xxxxxxx)
      const normalizeKenyaNumber = (num) => {
        if (!num) return null;
        let v = num.toString().trim();
        // remove spaces and common separators
        v = v.replace(/[^+\d]/g, '');
        if (v.startsWith('+')) return v;
        if (v.startsWith('0') && v.length === 10) return '+254' + v.slice(1);
        if (v.length === 9 && v.startsWith('7')) return '+254' + v;
        return v; // best-effort
      };

      const preferSms = !!reg.notifyBySms;

      // Function to attempt SMS
      const trySms = async () => {
        const smsTarget = normalizeKenyaNumber(reg.phoneNumber) || normalizeKenyaNumber(manager && manager.telephone);
        if (!smsTarget) return false;
        if (process.env.TWILIO_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
          try {
            const twilio = require('twilio');
            const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
            const smsText = `Your farmer account has been created. Username: ${user.username} Password: ${generatedPassword}`;
            await client.messages.create({ body: smsText, from: process.env.TWILIO_FROM, to: smsTarget });
            reg.credentialsSentToManager = true;
            await reg.save();
            console.log('Sent credentials via SMS to', smsTarget);
            return true;
          } catch (smsErr) {
            console.warn('Failed to send credentials SMS - Twilio may not be configured or installed', smsErr && smsErr.message);
            return false;
          }
        }
        return false;
      };

      // Function to attempt Email
      const tryEmail = async () => {
        if (!(manager && manager.email && process.env.EMAIL_USER && process.env.EMAIL_PASS)) return false;
        try {
          const nodemailer = require('nodemailer');
          const transporter = nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || 'gmail',
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
          });
          const mailOptions = {
            from: process.env.EMAIL_USER,
            to: manager.email,
            subject: 'Farmer account created - credentials',
            text: `The farmer registration for ${fullName} has been approved. Username: ${user.username}\nPassword: ${generatedPassword}\nPlease notify the farmer with these credentials.`
          };
          await transporter.sendMail(mailOptions);
          reg.credentialsSentToManager = true;
          await reg.save();
          return true;
        } catch (mailErr) {
          console.warn('Failed to send credentials email to manager', mailErr && mailErr.message);
          return false;
        }
      };

      if (preferSms) {
        // Try SMS first
        notified = await trySms();
        if (!notified) {
          // Fallback to email
          notified = await tryEmail();
        }
      } else {
        // Default: try email first, then SMS fallback
        notified = await tryEmail();
        if (!notified) {
          notified = await trySms();
        }
      }
    } catch (notifyErr) {
      console.warn('Admin notify credentials error:', notifyErr && notifyErr.message);
    }

    res.json({ success: true, data: { user: { id: user._id, username: user.username }, farmer: { id: farmer._id }, generatedPassword } });
  } catch (err) {
    console.error('Admin approve registration error:', err);
    res.status(500).json({ success: false, message: 'Failed to approve registration' });
  }
});

// Reject registration
router.put('/farmer-registrations/:id/reject', authenticate, requireRole(USER_ROLES.MANAGER), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const reg = await FarmerRegistration.findById(id);
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });
    if (reg.status !== 'pending') return res.status(400).json({ success: false, message: 'Registration is not pending' });
    reg.status = 'rejected';
    reg.approvedBy = req.user._id;
    reg.approvedAt = new Date();
    await reg.save();

    // Optionally notify manager by email about rejection
    try {
      const manager = await User.findById(reg.managerId);
      if (manager && manager.email && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          service: process.env.EMAIL_SERVICE || 'gmail',
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        });
        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: manager.email,
          subject: 'Farmer registration rejected',
          text: `Farmer registration for ${reg.firstName} ${reg.lastName} was rejected. Reason: ${reason || 'No reason provided'}`
        };
        await transporter.sendMail(mailOptions);
      }
    } catch (mailErr) {
      console.warn('Failed to send rejection email to manager', mailErr && mailErr.message);
    }

    res.json({ success: true, message: 'Registration rejected' });
  } catch (err) {
    console.error('Admin reject registration error:', err);
    res.status(500).json({ success: false, message: 'Failed to reject registration' });
  }
});
