const Payment = require('../models/payment');
const MilkRecord = require('../models/milkrecord');
const Farmer = require('../models/farmer');
const User = require('../models/user');
const { PAYMENT_STATUS, USER_ROLES } = require('../utils/constants');

// Auto-generate payment from milk records
exports.generatePayment = async (req, res) => {
  try {
    const { farmerId, periodStart, periodEnd } = req.body;

    // Validate mandatory fields
    if (!farmerId || !periodStart || !periodEnd) {
      return res.status(400).json({
        success: false,
        message: 'farmerId, periodStart, and periodEnd are required'
      });
    }

    // Find milk records for the period
    const milkRecords = await MilkRecord.find({
      farmerId,
      shopId: req.user.shopId,
      date: {
        $gte: new Date(periodStart),
        $lte: new Date(periodEnd)
      }
    });

    if (!milkRecords || milkRecords.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No milk records found for the specified period'
      });
    }

    // Calculate total amount
    const totalAmount = milkRecords.reduce((sum, record) => sum + record.totalAmount, 0);

    // Create payment
    const payment = new Payment({
      farmerId,
      shopId: req.user.shopId,
      amount: totalAmount,
      method: 'cash', // Default method
      status: PAYMENT_STATUS.PENDING,
      periodStart: new Date(periodStart),
      periodEnd: new Date(periodEnd),
      milkRecords: milkRecords.map(record => record._id)
    });

    await payment.save();

    res.status(201).json({
      success: true,
      data: payment
    });

  } catch (error) {
    console.error('Error generating payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating payment'
    });
  }
};

// Admin initiates payment (marks as approved / paid)
exports.adminInitiatePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { method, transactionReference, notes } = req.body;

    // Find payment and validate existence
    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.status !== PAYMENT_STATUS.PENDING && payment.status !== PAYMENT_STATUS.APPROVED) {
      return res.status(400).json({ success: false, message: 'Payment can only be initiated when pending or approved' });
    }

    // Admin should only process (initiate/confirm) MPESA or Bank payments.
    // Cash payments are handled and confirmed by the manager at the shop.
    const chosenMethod = (method || payment.paymentMethod || '').toLowerCase();
    if (chosenMethod === 'cash') {
      return res.status(400).json({ success: false, message: 'Admin cannot initiate cash payments. Managers confirm cash payments at the shop.' });
    }

    if (!['mpesa', 'bank'].includes(chosenMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method. Allowed methods for admin initiation: mpesa, bank' });
    }

    // Update payment with initiation details (admin records the payment request)
    payment.paymentMethod = chosenMethod;
    if (transactionReference) payment.transactionReference = transactionReference;
    payment.notes = notes || payment.notes;
    // Mark as initiated by admin
    payment.status = PAYMENT_STATUS.INITIATED;
    payment.initiatedBy = req.user._id;
    payment.initiatedAt = new Date();

    await payment.save();

    // Attempt to notify manager and farmer via email (if configured)
    try {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || 'gmail',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
      });

      // Notify manager (createdBy is expected to be the manager who approved)
      try {
        const managerUser = await User.findById(payment.createdBy);
        if (managerUser && managerUser.email && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
          const mailOptions = {
            from: process.env.EMAIL_USER,
            to: managerUser.email,
            subject: `Payment processed for ${payment._id}`,
            text: `Payment for farmer ${payment.farmerId} (amount Ksh ${payment.totalAmount || payment.amount || 0}) has been processed by admin. Transaction reference: ${payment.transactionReference || 'N/A'}.`
          };
          await transporter.sendMail(mailOptions);
          payment.managerNotified = true;
          payment.managerNotifiedAt = new Date();
        }
      } catch (mErr) {
        console.warn('Failed to notify manager by email', mErr && mErr.message);
      }

      // Notify farmer (if farmer email present)
      try {
        const farmer = await Farmer.findById(payment.farmerId);
        if (farmer && farmer.email && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
          const mailOptions = {
            from: process.env.EMAIL_USER,
            to: farmer.email,
            subject: 'Payment confirmation',
            text: `Dear ${farmer.firstName},\n\nYour payment of Ksh ${payment.totalAmount || payment.amount || 0} for the period ${payment.periodStart?.toISOString?.() || ''} - ${payment.periodEnd?.toISOString?.() || ''} has been transferred via ${payment.paymentMethod}. Transaction reference: ${payment.transactionReference || 'N/A'}.\n\nRegards,\nAdmin`,
          };
          await transporter.sendMail(mailOptions);
          payment.farmerNotified = true;
          payment.farmerNotifiedAt = new Date();
        }
      } catch (fErr) {
        console.warn('Failed to notify farmer by email', fErr && fErr.message);
      }

      // Save notification flags
      await payment.save();
    } catch (errNotify) {
      console.warn('Notification attempt failed:', errNotify && errNotify.message);
    }

    res.json({ success: true, data: payment });
  } catch (error) {
    console.error('Error admin initiating payment:', error);
    res.status(500).json({ success: false, message: 'Error initiating payment' });
  }
};

// Manager confirms payment to farmer (manager sends confirmation to farmer)
exports.managerConfirmPayment = async (req, res) => {
  try {
    const { id } = req.params;

    // Manager must only confirm payments for their shop
    const payment = await Payment.findById(id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    // Ensure manager belongs to the same shop
    if (req.user.shopId && payment.shopId.toString() !== req.user.shopId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Payment belongs to a different shop' });
    }

    // Manager should only confirm cash payments (cash is paid at shop by manager)
    if (payment.paymentMethod !== 'cash') {
      return res.status(403).json({ success: false, message: 'Managers can only confirm cash payments. Non-cash payments are confirmed by admin after transfer.' });
    }

    if (payment.status !== PAYMENT_STATUS.APPROVED) {
      return res.status(400).json({ success: false, message: 'Only approved payments can be confirmed by manager' });
    }

    payment.status = PAYMENT_STATUS.CONFIRMED;
    payment.confirmedBy = req.user._id;
    payment.confirmedAt = new Date();
    await payment.save();

    res.json({ success: true, data: payment });
  } catch (error) {
    console.error('Error manager confirming payment:', error);
    res.status(500).json({ success: false, message: 'Error confirming payment' });
  }
};

// Manager approves payment and sends request to admin (manager -> admin workflow)
exports.managerApprovePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { method, notes } = req.body;

    const payment = await Payment.findById(id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    // Ensure manager belongs to the same shop
    if (req.user.shopId && payment.shopId.toString() !== req.user.shopId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Payment belongs to a different shop' });
    }

    if (payment.status !== PAYMENT_STATUS.PENDING) {
      return res.status(400).json({ success: false, message: 'Only pending payments can be approved by manager' });
    }

    const chosenMethod = (method || payment.paymentMethod || '').toLowerCase();
    if (!['cash', 'mpesa', 'bank'].includes(chosenMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method. Allowed: cash, mpesa, bank' });
    }

    payment.status = PAYMENT_STATUS.APPROVED;
    payment.paymentMethod = chosenMethod;
    payment.notes = notes || payment.notes;
    payment.approvedBy = req.user._id; // mark the approver (manager)
    payment.approvedAt = new Date();
    await payment.save();

    // If method is mpesa/bank, manager should notify admin via the UI/workflow to perform transfer.
    res.json({ success: true, data: payment });
  } catch (error) {
    console.error('Error manager approving payment:', error);
    res.status(500).json({ success: false, message: 'Error approving payment' });
  }
};

// Farmer confirms payment receipt (unchanged semantics but now also accepts manager confirmations existing)
exports.confirmPayment = async (req, res) => {
  try {
    const { id } = req.params;

    // If manager calls this route it will be rejected by route-level requireRole; farmer uses it
    const farmer = await Farmer.findOne({ userId: req.user._id });
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer profile not found' });

    const payment = await Payment.findById(id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    if (payment.farmerId.toString() !== farmer._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Cannot confirm payment for another farmer' });
    }

    if (payment.status !== PAYMENT_STATUS.APPROVED) {
      return res.status(400).json({ success: false, message: 'Only approved payments can be confirmed' });
    }

    // Allow farmer to provide a transactionReference when confirming if admin didn't provide one
    const { transactionReference } = req.body || {};
    if ((payment.paymentMethod === 'mpesa' || payment.paymentMethod === 'bank')) {
      if (!payment.transactionReference && !transactionReference) {
        return res.status(400).json({ success: false, message: 'Transaction reference is required for MPESA/Bank payments' });
      }
      if (transactionReference) payment.transactionReference = transactionReference;
    }

    payment.status = PAYMENT_STATUS.CONFIRMED;
    payment.confirmedBy = req.user._id;
    payment.confirmedAt = new Date();
    await payment.save();

    res.json({ success: true, data: payment });
  } catch (error) {
    console.error('Error confirming payment:', error);
    res.status(500).json({ success: false, message: 'Error confirming payment' });
  }
};

// List payments with role-based filtering
// Get payments that need admin processing (approved payments via MPESA/bank)
exports.getAdminPaymentQueue = async (req, res) => {
  try {
    const { shopId, startDate, endDate } = req.query;
    
    // Base query for approved payments that need admin processing
    let query = {
      status: 'approved',
      paymentMethod: { $in: ['mpesa', 'bank'] }
    };

    // Add shop filter if provided
    if (shopId) {
      query.shopId = shopId;
    }

    // Add date range if provided
    if (startDate && endDate) {
      query.periodStart = { $gte: new Date(startDate) };
      query.periodEnd = { $lte: new Date(endDate) };
    }

    const payments = await Payment.find(query)
      .populate('farmerId', 'firstName lastName phoneNumber email')
      .populate('shopId', 'name location')
      .populate('approvedBy', 'username')
      .sort({ approvedAt: -1 })
      .lean();

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    console.error('Error getting admin payment queue:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving payments for processing'
    });
  }
};

exports.listPayments = async (req, res) => {
  try {
    console.log('=== listPayments called ===');
    console.log('User details:', {
      id: req.user._id,
      role: req.user.role,
      shopId: req.user.shopId,
      headers: req.headers
    });

  const { status, startDate, endDate, shopId, shop } = req.query;
    let query = {};

    // Build date range filter if provided
    if (startDate && endDate) {
      query.periodStart = { $gte: new Date(startDate) };
      query.periodEnd = { $lte: new Date(endDate) };
    }

    // Add status filter if provided
    if (status) {
      query.status = status;
    }

    // Allow admin to filter by shop via query param (shopId or shop)
    const shopFilter = shopId || shop;
    if (shopFilter) {
      query.shopId = shopFilter;
    }

    // Role-based filtering
    if (req.user.role === USER_ROLES.SHOPKEEPER) {
      console.log('Shopkeeper role detected, adding shopId filter:', req.user.shopId);
      query.shopId = req.user.shopId;
    } else if (req.user.role === USER_ROLES.FARMER) {
      console.log('Farmer role detected, finding farmer profile');
      const farmer = await Farmer.findOne({ userId: req.user._id });
      
      if (!farmer) {
        console.log('No farmer profile found for userId:', req.user._id);
        return res.status(404).json({
          success: false,
          message: 'Farmer profile not found'
        });
      }
      
      console.log('Farmer found:', farmer._id);
      query.farmerId = farmer._id;
    } else if (req.user.role === USER_ROLES.MANAGER) {
      // Manager: no additional filtering, return all payments (optionally filter by query params above)
      console.log('Manager role detected: returning all payments (subject to provided filters)');
    } else {
      // Unknown role: restrict access
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    console.log('Final query:', JSON.stringify(query, null, 2));

    try {
      console.log('Executing payment query with:', JSON.stringify(query, null, 2));
      
      // First find the payments without population to check the base query
      const basePayments = await Payment.find(query).lean();
      console.log('Base payments found:', basePayments.length);
      
      // Then do the full population
      const payments = await Payment.find(query)
        .populate('farmerId', 'firstName lastName phoneNumber email')
        .populate('shopId', 'name location')
        .populate('approvedBy', 'username')
        .sort({ createdAt: -1 })
        .lean();

      console.log('Populated payments found:', payments.length);
      
      if (payments.length > 0) {
        const samplePayment = payments[0];
        console.log('Sample payment:', {
          id: samplePayment._id,
          farmer: samplePayment.farmerId,
          shop: samplePayment.shopId,
          status: samplePayment.status,
          amount: samplePayment.amount,
          milkRecordsCount: samplePayment.milkRecords?.length
        });
      } else {
        console.log('No payments found');
      }

      // Send response
      res.json({
        success: true,
        data: payments
      });
    } catch (dbError) {
      console.error('Database error in payment population:', dbError);
      return res.status(500).json({
        success: false,
        message: 'Error retrieving payments: ' + dbError.message
      });
    }

  } catch (error) {
    console.error('Error listing payments:', error);
    res.status(500).json({
      success: false,
      message: 'Error listing payments'
    });
  }
};

// Get single payment with full details
exports.getPaymentDetails = async (req, res) => {
  try {
    const { id } = req.params;

    // Find payment with populated relationships
    const payment = await Payment.findById(id)
      .populate('farmerId', 'firstName middleName lastName phoneNumber email')
      .populate('milkRecords')
      .populate('approvedBy', 'username');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Validate access based on role
    if (req.user.role === USER_ROLES.SHOPKEEPER) {
      if (payment.shopId.toString() !== req.user.shopId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized: Payment belongs to different shop'
        });
      }
    } else {
      // For farmers, validate ownership
      const farmer = await Farmer.findOne({ userId: req.user._id });
      if (!farmer || payment.farmerId._id.toString() !== farmer._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized: Cannot view payment details for another farmer'
        });
      }
    }

    res.json({
      success: true,
      data: payment
    });

  } catch (error) {
    console.error('Error getting payment details:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting payment details'
    });
  }
};

// Manager acknowledges admin-confirmed payment notifications (dismiss in UI)
exports.managerAcknowledgePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await Payment.findById(id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    // Only shopkeepers of the same shop can acknowledge
    if (req.user.role !== USER_ROLES.SHOPKEEPER) {
      return res.status(403).json({ success: false, message: 'Only shopkeepers can acknowledge notifications' });
    }
    if (req.user.shopId && payment.shopId.toString() !== req.user.shopId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Payment belongs to a different shop' });
    }

    // Only acknowledge payments that were notified by manager
    if (!payment.managerNotified) {
      return res.status(400).json({ success: false, message: 'Payment has no pending shopkeeper notification' });
    }

    payment.managerAcknowledged = true;
    payment.managerAcknowledgedAt = new Date();
    payment.managerAcknowledgedBy = req.user._id;
    // Optionally clear managerNotified so it doesn't keep showing
    payment.managerNotified = false;
    await payment.save();

    res.json({ success: true, data: payment });
  } catch (error) {
    console.error('Error acknowledging manager notification:', error);
    res.status(500).json({ success: false, message: 'Error acknowledging notification' });
  }
};

// Get payments for a farmer by their userId (farmer-only)
exports.getPaymentsForFarmerUser = async (req, res) => {
  try {
    const { userId } = req.params;

    // Only farmers may call this and only for themselves
    if (req.user.role !== USER_ROLES.FARMER) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    if (req.user._id.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Cannot access payments for another user' });
    }

    const farmer = await Farmer.findOne({ userId: req.user._id });
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer profile not found' });

    const payments = await Payment.find({ farmerId: farmer._id })
      .populate('farmerId', 'firstName lastName phoneNumber')
      .populate('approvedBy', 'username')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: payments });
  } catch (error) {
    console.error('Error getting farmer payments:', error);
    res.status(500).json({ success: false, message: 'Error getting farmer payments' });
  }
};