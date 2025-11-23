const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  managerName: {
    type: String,
    required: false,
    trim: true
  },
  // Optional phone number for shopkeeper/contact
  phoneNumber: {
    type: String,
    required: false,
    trim: true
  },
  // Reference to the manager's user account (will be created during registration)
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  farmers: [{
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer'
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
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Add indexes for frequent queries
// Use sparse index on managerId so multiple shops can have null managerId
shopSchema.index({ managerId: 1 }, { sparse: true });
shopSchema.index({ isActive: 1 });


// Method to change password for the shopkeeper (delegates to User model via managerId)
shopSchema.methods.changePassword = async function(newPassword) {
  const User = require('./user');
  if (!this.managerId) throw new Error('No managerId associated with this shop');
  const user = await User.findById(this.managerId);
  if (!user) throw new Error('Associated manager user not found');
  return await user.changePassword(newPassword);
};

const Shop = mongoose.model('Shop', shopSchema);
module.exports = { Shop };