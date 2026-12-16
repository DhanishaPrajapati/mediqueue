const mongoose = require('mongoose');

const detectedTestItemSchema = new mongoose.Schema({
  testName: { type: String, required: true },
  code: { type: String, default: '' },
  category: { type: String, default: 'Laboratory' },
  departmentName: { type: String, default: 'Pathology' },
  confidence: { type: Number, default: 0.95 },
  matchedKeywords: { type: [String], default: [] }
}, { _id: false });

const departmentMappingSchema = new mongoose.Schema({
  departmentName: { type: String, required: true },
  departmentCode: { type: String, default: '' },
  tests: { type: [String], default: [] },
  suggestedDepartmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' }
}, { _id: false });

const medicalReportSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  fileName: { type: String, required: true },
  fileType: { type: String, required: true }, // 'pdf', 'image/jpeg', 'image/png'
  fileSize: { type: Number, default: 0 },
  storedPath: { type: String, default: '' },
  rawExtractedText: { type: String, default: '' },
  detectedTests: [detectedTestItemSchema],
  departmentMappings: [departmentMappingSchema],
  disclaimer: { 
    type: String, 
    default: 'PROTOTYPE DISCLAIMER: MediQueue diagnostic test extraction is for clinical scheduling assistance only and does not formulate medical diagnoses or treatment recommendations.' 
  },
  processedByAi: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('MedicalReport', medicalReportSchema);
