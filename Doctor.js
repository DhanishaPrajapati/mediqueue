const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  specialization: { type: String, required: true },
  qualification: { type: String, default: 'MBBS, MD' },
  experienceYears: { type: Number, default: 8 },
  roomNumber: { type: String, default: 'Room 204' },
  averageConsultationTime: { type: Number, default: 12 }, // in minutes
  status: { type: String, enum: ['Available', 'Busy', 'On Break'], default: 'Available' },
  consultationFee: { type: Number, default: 50 },
  rating: { type: Number, default: 4.9 },
  availableDays: { type: [String], default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] },
  slots: { 
    type: [String], 
    default: [
      '09:00 AM', '09:20 AM', '09:40 AM', 
      '10:00 AM', '10:20 AM', '10:40 AM', 
      '11:00 AM', '11:20 AM', '11:40 AM', 
      '02:00 PM', '02:20 PM', '02:40 PM', 
      '03:00 PM', '03:20 PM', '03:40 PM', 
      '04:00 PM'
    ] 
  }
}, { timestamps: true });

module.exports = mongoose.model('Doctor', doctorSchema);
