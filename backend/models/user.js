const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { USER_ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    minlength: 3
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  middleName: {
    type: String,
    trim: true,
    default: ''
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: false,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format'],
    sparse: true // Allow multiple null values for SMS-only shopkeepers
  },
  telephone: {
    type: String,
    required: function() { return this.role === USER_ROLES.SHOPKEEPER; },
    trim: true,
    match: [/^0(?:7\d{8}|1\d{8})$/, 'Invalid Kenya telephone number (must be 07XXXXXXXX or 01XXXXXXXX)']
  },
  idNumber: {
    type: String,
    required: function() { return this.role === USER_ROLES.SHOPKEEPER; },
    trim: true,
    match: [/^\d+$/, 'ID number must contain only digits']
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: Object.values(USER_ROLES),
    required: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: false // Not required initially, will be set after shop creation
  },
  resetPasswordToken: {
    type: String,
    required: false
  },
  resetPasswordExpires: {
    type: Date,
    required: false
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  virtuals: true,
  toJSON: { virtuals: true }
});

// Virtual property: combine firstName, middleName, lastName
userSchema.virtual('name').get(function() {
  const parts = [this.firstName, this.middleName, this.lastName].filter(p => p && p.trim());
  return parts.join(' ');
});

// Exclude password from responses
userSchema.set('toJSON', {
  transform: function(doc, ret, options) {
    delete ret.password;
    return ret;
  }
});

// Compound index for fast login and multi-tenant queries
userSchema.index({ username: 1, shopId: 1 });
userSchema.index({ role: 1, shopId: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  try {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Instance method to compare passwords
userSchema.methods.checkPassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};


// Instance method to change password
userSchema.methods.changePassword = async function(newPassword) {
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(newPassword, salt);
  await this.save();
  return true;
};

module.exports = mongoose.model('User', userSchema);
