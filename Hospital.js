const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema({
  name: { type: String, required: true },
  city: { type: String, default: 'Metropolis' },
  address: { type: String, default: '123 Healthcare Blvd' },
  phone: { type: String, default: '+1 (555) 019-2834' },
  emergencyContact: { type: String, default: '911' },
  rating: { type: Number, default: 4.8 },
  imageUrl: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Hospital', hospitalSchema);
