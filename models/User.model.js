const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  authId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Auth',
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  phoneNumber: String,
  businessName: String,
  address: String,
}, {
  timestamps: true
});

module.exports = mongoose.model('User', userSchema);
