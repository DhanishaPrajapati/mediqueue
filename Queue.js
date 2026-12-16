const mongoose = require('mongoose');

const activePatientSchema = new mongoose.Schema({
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  patientName: { type: String, required: true },
  tokenNumber: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['Waiting', 'With Doctor', 'Completed', 'Skipped', 'Cancelled'], 
    default: 'Waiting' 
  },
  queuePosition: { type: Number, default: 1 },
  estimatedWaitMinutes: { type: Number, default: 0 },
  consultationStartTime: { type: Date },
  consultationEndTime: { type: Date }
}, { _id: true });

const queueSchema = new mongoose.Schema({
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  currentToken: { type: Number, default: 0 },
  currentPatient: {
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    patientName: { type: String, default: '' },
    tokenNumber: { type: Number, default: 0 }
  },
  activeQueue: [activePatientSchema],
  averageConsultationTime: { type: Number, default: 12 },
  doctorStatus: { type: String, enum: ['Available', 'Busy', 'On Break'], default: 'Available' },
  status: { type: String, enum: ['Active', 'Paused', 'Closed'], default: 'Active' },
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Queue', queueSchema);
