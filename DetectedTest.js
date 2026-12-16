const mongoose = require('mongoose');

const detectedTestSchema = new mongoose.Schema({
  testName: { type: String, required: true, unique: true },
  aliases: { type: [String], default: [] },
  defaultDepartment: { type: String, required: true },
  category: { type: String, default: 'General Pathology' },
  standardDurationMinutes: { type: Number, default: 15 },
  description: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('DetectedTest', detectedTestSchema);
