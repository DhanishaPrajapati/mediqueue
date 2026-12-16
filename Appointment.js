const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  slotTime: { type: String, required: true }, // e.g. "10:20 AM"
  tokenNumber: { type: Number, required: true },
  symptoms: { type: String, default: 'General Consultation' },
  status: { 
    type: String, 
    enum: ['Booked', 'In Queue', 'With Doctor', 'Completed', 'Skipped', 'Cancelled', 'Rescheduled'], 
    default: 'In Queue' 
  },
  queuePosition: { type: Number, default: 1 },
  estimatedWaitMinutes: { type: Number, default: 15 },
  rescheduledFrom: {
    previousDate: String,
    previousSlot: String,
    rescheduledAt: Date
  },
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
