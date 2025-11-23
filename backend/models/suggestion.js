const mongoose = require('mongoose');

const SUGGESTION_TYPES = ['suggestion', 'complaint'];
const SUGGESTION_STATUS = ['pending', 'reviewed', 'resolved', 'dismissed', 'forwarded'];

const suggestionSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: false,
    index: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: SUGGESTION_TYPES
  },
  // Target determines intended recipient: shopkeeper (shop-level) or manager (escalated to manager)
  target: {
    type: String,
    enum: ['shopkeeper', 'manager'],
    default: 'shopkeeper'
  },
  subject: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 2000
  },
  status: {
    type: String,
    required: true,
    enum: SUGGESTION_STATUS,
    default: 'pending'
  },
  // Conversation/messages array to allow manager/shopkeeper <-> farmer replies
  messages: [{
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String },
    message: { type: String, maxlength: 2000 },
    visibleTo: [{ type: String }],
    createdAt: { type: Date, default: Date.now }
  }],
  // Escalation flag when manager forwards to admin
  escalated: { type: Boolean, default: false },
  forwardedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  forwardedAt: Date,
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  response: {
    type: String,
    maxlength: 2000
  },
  resolvedAt: Date
}, {
  timestamps: true
});

// Pre-save hooks to set review/resolution timestamps
suggestionSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    if (this.status !== 'pending' && !this.reviewedAt) this.reviewedAt = new Date();
    if (this.status === 'resolved' && !this.resolvedAt) this.resolvedAt = new Date();
  }
  next();
});

// Virtual
suggestionSchema.virtual('isUnread').get(function() {
  return this.status === 'pending';
});

// Indexes
suggestionSchema.index({ shopId: 1, status: 1, createdAt: -1 });
suggestionSchema.index({ farmerId: 1, createdAt: -1 });
suggestionSchema.index({ type: 1, status: 1 });
suggestionSchema.index({ reviewedBy: 1 });
suggestionSchema.index({ escalated: 1, escalatedAt: -1 });

module.exports = mongoose.model('Suggestion', suggestionSchema);
