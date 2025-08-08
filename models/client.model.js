const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  email: String,
  company: String,
  phone: String,
  address: String,
}, {
  timestamps: true
});

module.exports = mongoose.model('Client', clientSchema);
