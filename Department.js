const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g. Pathology, Biochemistry, Endocrinology, Cardiology, Radiology, General Medicine
  code: { type: String, uppercase: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
  floor: { type: String, default: '1st Floor' },
  description: { type: String, default: '' },
  iconName: { type: String, default: 'Activity' }
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);
