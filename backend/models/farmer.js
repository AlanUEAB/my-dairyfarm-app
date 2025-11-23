const mongoose = require('mongoose');
const { MILK_SESSIONS } = require('../utils/constants');

const farmerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  farmerId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  middleName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: false,
    trim: true,
    lowercase: true
  },
  // Payment preferences stored on farmer profile
  paymentMethod: {
    type: String,
    enum: ['cash','mpesa','bank'],
    default: 'cash'
  },
  mpesaNumber: { type: String, trim: true },
  bankAccountNumber: { type: String, trim: true },
  collectionTimes: {
    type: [{
      type: String,
      enum: Object.values(MILK_SESSIONS)
    }],
    required: true,
    validate: [
      {
        validator: function(times) {
          return times.length > 0 && times.length <= 2;
        },
        message: 'Farmer must have 1 or 2 collection times'
      }
    ]
  },
  shops: [{
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  milkingSchedule: [{
    type: String,
    enum: Object.values(MILK_SESSIONS)
  }],
  pricePerLiter: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'deleted'],
    default: 'active'
  },
  suspendedAt: Date,
  suspendedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  suspensionReason: {
    type: String
  }
}, {
  timestamps: true
});

// Virtual for full name
farmerSchema.virtual('fullName').get(function() {
  if (this.middleName) {
    return `${this.firstName} ${this.middleName} ${this.lastName}`.replace(/\s+/g, ' ').trim();
  }
  return `${this.firstName} ${this.lastName}`.trim();
});

farmerSchema.set('toJSON', { virtuals: true, transform: function(doc, ret) { delete ret.__v; return ret; } });

// Indexes
farmerSchema.index({ shopId: 1, status: 1 });
farmerSchema.index({ userId: 1 });
farmerSchema.index({ farmerId: 1 });
farmerSchema.index({ phoneNumber: 1 });

// Basic phone validation helper
function validatePhoneNumber(value) {
  // Very basic: allow digits, spaces, +, -, parentheses
  const re = /^[+()\d\-\s]{7,20}$/;
  return re.test(value);
}

farmerSchema.path('phoneNumber').validate(function(value) {
  return validatePhoneNumber(value);
}, 'Invalid phone number format');


// Method to change password for the farmer (delegates to User model)
farmerSchema.methods.changePassword = async function(newPassword) {
  const User = require('./user');
  const user = await User.findById(this.userId);
  if (!user) throw new Error('Associated user not found');
  return await user.changePassword(newPassword);
};

const Farmer = mongoose.model('Farmer', farmerSchema);
module.exports = Farmer;
