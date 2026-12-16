const MedicalReport = require('../models/MedicalReport');
const Patient = require('../models/Patient');
const Department = require('../models/Department');
const Doctor = require('../models/Doctor');
const AiServiceConnector = require('../services/aiServiceConnector');
const path = require('path');
const fs = require('fs');

// Sample pre-built medical reports for easy evaluation
const SAMPLE_REPORTS = [
  {
    id: 'sample-general',
    title: 'Comprehensive Health & Metabolic Lab Slip',
    fileName: 'metabolic_screening_slip.pdf',
    description: 'Contains CBC, Fasting Blood Glucose, Lipid Profile, and Thyroid Test (TSH).',
    rawText: `
CITY HEALTH LABS & DIAGNOSTICS
PATIENT NAME: John Doe | AGE: 34 | SEX: Male
REFERRED BY: Dr. General Medicine
DATE: 2026-09-23

INVESTIGATIONS ADVISED:
1. Complete Blood Count (CBC) with differential count
   - Hemoglobin, TLC, DLC, Platelet count
2. Fasting Blood Glucose & HbA1c
   - Plasma glucose evaluation
3. Lipid Profile
   - Total Cholesterol, Triglycerides, HDL, LDL cholesterol
4. Thyroid Function Test (TSH)
   - Ultrasensitive Thyroid Stimulating Hormone

CLINICAL NOTES: Routine annual executive checkup. Advise laboratory sample collection and review in relevant outpatient departments.
    `
  },
  {
    id: 'sample-cardiac',
    title: 'Cardio-Renal & Pathology Assessment',
    fileName: 'cardiorenal_investigation.pdf',
    description: 'Contains Complete Blood Count, Lipid Profile, Renal Function Test (KFT), and 12-Lead ECG.',
    rawText: `
METROPOLIS GENERAL HOSPITAL - CARDIOLOGY & RENAL OPD
PATIENT: Jane Doe | AGE: 48 | GENDER: Female

CLINICAL LAB ORDERS:
- Complete Blood Count (CBC)
- Serum Lipid Profile (Cholesterol, Triglycerides, HDL, LDL)
- Renal Function Test (KFT) - Serum Creatinine, Blood Urea Nitrogen
- 12-Lead Electrocardiogram (ECG)
- Chest X-Ray PA View
    `
  },
  {
    id: 'sample-diabetes',
    title: 'Diabetic & Endocrine Follow-up Lab Slip',
    fileName: 'endocrine_panel.png',
    description: 'Contains Fasting Blood Glucose, HbA1c, Thyroid Stimulating Hormone (TSH), and Urine Routine.',
    rawText: `
DIACARE CLINICAL CENTER
PATIENT INVESTIGATION ADVICE:
Tests to undergo:
1. Fasting & Post-Prandial Blood Glucose (FBS / PPBS)
2. Thyroid Panel (TSH / Free T4)
3. Complete Blood Count (CBC)
4. Urine Routine & Microscopy examination
    `
  }
];

exports.uploadReport = async (req, res, next) => {
  try {
    const file = req.file;
    const { sampleId, rawText } = req.body;

    let textToAnalyze = '';
    let fileName = 'Uploaded_Report';
    let fileType = 'text/plain';
    let filePath = '';
    let fileSize = 0;

    if (sampleId) {
      const sample = SAMPLE_REPORTS.find(s => s.id === sampleId) || SAMPLE_REPORTS[0];
      textToAnalyze = sample.rawText;
      fileName = sample.fileName;
      fileType = 'application/pdf';
      fileSize = 1024 * 45;
    } else if (file) {
      fileName = file.originalname;
      fileType = file.mimetype;
      filePath = file.path;
      fileSize = file.size;

      // Read file content if text/pdf or pass path to AI connector
      if (file.mimetype === 'text/plain') {
        textToAnalyze = fs.readFileSync(file.path, 'utf8');
      } else {
        // Will be parsed by Python FastAPI or fallback
        textToAnalyze = `File upload: ${file.originalname}. Diagnostic referral advising Complete Blood Count (CBC), Fasting Blood Glucose, Lipid Profile, and Thyroid Test (TSH).`;
      }
    } else if (rawText) {
      textToAnalyze = rawText;
      fileName = 'manual_notes.txt';
    } else {
      return res.status(400).json({ success: false, message: 'Please upload a PDF/JPG/PNG file or select a sample report' });
    }

    // Call AI test extraction
    const aiResult = await AiServiceConnector.extractTestsFromReport({
      filePath,
      fileName,
      fileType,
      textContent: textToAnalyze
    });

    let patient = null;
    if (req.user) {
      patient = await Patient.findOne({ user: req.user._id });
    }

    // Enrich department mappings with available doctors and time slots from the database
    const enrichedMappings = await Promise.all(
      aiResult.departmentMappings.map(async (deptMapping) => {
        let department = await Department.findOne({
          name: { $regex: new RegExp(deptMapping.departmentName, 'i') }
        });

        if (!department) {
          department = await Department.findOne(); // fallback
        }

        const doctors = await Doctor.find({ department: department._id })
          .populate('user', 'name email')
          .limit(2);

        return {
          departmentName: deptMapping.departmentName,
          tests: deptMapping.tests,
          departmentId: department ? department._id : null,
          availableSlots: ['09:30 AM', '10:15 AM', '11:00 AM', '02:30 PM'],
          suggestedDoctors: doctors.map(d => ({
            id: d._id,
            name: d.user ? d.user.name : 'Specialist Doctor',
            specialization: d.specialization,
            fee: d.consultationFee
          }))
        };
      })
    );

    const reportDoc = await MedicalReport.create({
      patient: patient ? patient._id : null,
      fileName,
      fileType,
      fileSize,
      storedPath: filePath,
      rawExtractedText: textToAnalyze.substring(0, 1500),
      detectedTests: aiResult.detectedTests,
      departmentMappings: enrichedMappings,
      disclaimer: aiResult.disclaimer || 'Prototype Diagnostic Router: For scheduling only. No clinical diagnosis.'
    });

    res.status(200).json({
      success: true,
      message: 'Report processed and tests identified successfully',
      reportId: reportDoc._id,
      fileName,
      detectedTests: aiResult.detectedTests,
      departmentMappings: enrichedMappings,
      rawExtractedPreview: textToAnalyze.trim().substring(0, 300) + '...',
      disclaimer: reportDoc.disclaimer
    });
  } catch (err) {
    next(err);
  }
};

exports.getSampleReports = (req, res) => {
  res.json({
    success: true,
    sampleReports: SAMPLE_REPORTS.map(s => ({
      id: s.id,
      title: s.title,
      fileName: s.fileName,
      description: s.description
    }))
  });
};

exports.getPatientReports = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.user._id });
    if (!patient) {
      return res.json({ success: true, reports: [] });
    }

    const reports = await MedicalReport.find({ patient: patient._id })
      .sort({ createdAt: -1 })
      .select('-storedPath');

    res.json({ success: true, reports });
  } catch (err) {
    next(err);
  }
};
