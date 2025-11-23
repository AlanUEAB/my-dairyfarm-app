const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  periodStart: {
    type: Date,
    required: true
  },
  periodEnd: {
    type: Date,
    required: true
  },
  totalLiters: {
    type: Number,
    required: true
  },
  ratePerLiter: {
    type: Number,
    required: true
  },
  totalAmount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    // normalized to lowercase values used by controllers/frontend
    enum: ['cash', 'mpesa', 'bank'],
    required: true
  },
  transactionReference: {
    type: String
  },
  // Which admin approved/paid this payment
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  // Whether admin has notified the manager that payment has been made
  managerNotified: {
    type: Boolean,
    default: false
  },
  managerNotifiedAt: {
    type: Date
  },
  // Whether admin has notified the farmer that payment has been made
  farmerNotified: {
    type: Boolean,
    default: false
  },
  farmerNotifiedAt: {
    type: Date
  },
  // Whether manager has acknowledged the admin notification (UI dismissed)
  managerAcknowledged: {
    type: Boolean,
    default: false
  },
  managerAcknowledgedAt: {
    type: Date
  },
  managerAcknowledgedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    // match backend constants (lowercase)
    enum: ['pending', 'approved', 'confirmed', 'rejected'],
    default: 'pending'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  confirmedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  confirmedAt: {
    type: Date
  },
  date: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

paymentSchema.index({ farmerId: 1, date: -1 });
paymentSchema.index({ shopId: 1, date: -1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);