const mongoose = require('mongoose');

const farmRegSchema = new mongoose.Schema({
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Username and password are intentionally NOT collected from managers. Admin will generate credentials on approval.
  farmerId: { type: String, required: true, trim: true },
  firstName: { type: String, required: true, trim: true },
  middleName: { type: String, trim: true, default: '' },
  lastName: { type: String, required: true, trim: true },
  phoneNumber: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  // Payment preferences: cash, mpesa (requires mpesaNumber), bank (requires bankAccountNumber)
  paymentMethod: { type: String, enum: ['cash','mpesa','bank'], default: 'cash' },
  mpesaNumber: { type: String, trim: true },
  bankAccountNumber: { type: String, trim: true },
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  shopDetails: {
    name: String,
    location: String,
    managerName: String
  },
  collectionTimes: [{ type: String }],
  // Price per liter set by manager during farmer registration
  pricePerLiter: { type: Number, required: true, min: 0 },
  // If true, admin should notify the farmer via SMS with credentials when approved
  notifyBySms: { type: Boolean, default: false },
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  generatedPassword: { type: String },
  credentialsSentToManager: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('FarmerRegistration', farmRegSchema);
