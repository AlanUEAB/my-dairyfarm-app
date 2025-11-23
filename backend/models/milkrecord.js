const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true
  },
  recordedAt: {
    type: Date,
    required: true
  }
});

const milkRecordSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true,
    index: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true,
    index: true
  },
  date: {
    type: Date,
    required: true,
    index: true
  },
  firstCollection: collectionSchema,
  secondCollection: collectionSchema,
  ratePerLiter: {
    type: Number,
    required: true
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
  ,
  // Workflow status for shopkeeper/manager flow
  status: {
    type: String,
    enum: ['draft', 'approved_by_shopkeeper', 'sent_to_manager', 'paid'],
    default: 'draft',
    index: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  sentToManagerBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  sentToManagerAt: {
    type: Date
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('MilkRecord', milkRecordSchema);