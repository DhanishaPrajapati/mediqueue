const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

// Built-in medical test dictionary and department mappings for guaranteed fallback
const TEST_CATALOG = [
  {
    testName: 'Complete Blood Count (CBC)',
    aliases: ['cbc', 'complete blood count', 'hemoglobin', 'wbc', 'platelet', 'rbc', 'hematocrit', 'tlc', 'dlc'],
    department: 'Pathology',
    category: 'Hematology'
  },
  {
    testName: 'Fasting & Post-Prandial Blood Glucose',
    aliases: ['blood glucose', 'glucose', 'fasting blood sugar', 'fbs', 'ppbs', 'hba1c', 'random blood sugar', 'sugar level'],
    department: 'Pathology',
    category: 'Diabetes Screening'
  },
  {
    testName: 'Lipid Profile',
    aliases: ['lipid profile', 'cholesterol', 'triglycerides', 'hdl', 'ldl', 'vldl', 'lipid panel'],
    department: 'Biochemistry',
    category: 'Cardiovascular Risk'
  },
  {
    testName: 'Thyroid Stimulating Hormone (TSH / Thyroid Panel)',
    aliases: ['thyroid', 'tsh', 't3', 't4', 'free t3', 'free t4', 'thyroid profile', 'thyroxine'],
    department: 'Endocrinology',
    category: 'Hormone Assessment'
  },
  {
    testName: 'Liver Function Test (LFT)',
    aliases: ['lft', 'liver function', 'sgot', 'sgpt', 'alt', 'ast', 'bilirubin', 'alkaline phosphatase'],
    department: 'Biochemistry',
    category: 'Hepatic Panel'
  },
  {
    testName: 'Kidney Function Test / Renal Profile (KFT)',
    aliases: ['kft', 'renal function', 'creatinine', 'urea', 'bun', 'uric acid', 'kidney panel'],
    department: 'Biochemistry',
    category: 'Renal Panel'
  },
  {
    testName: '12-Lead Electrocardiogram (ECG)',
    aliases: ['ecg', 'ekg', 'electrocardiogram', 'heart tracing', 'arrhythmia screening'],
    department: 'Cardiology',
    category: 'Cardiac Diagnostics'
  },
  {
    testName: 'Chest X-Ray PA View',
    aliases: ['chest x-ray', 'x-ray chest', 'cxr', 'radiograph', 'x-ray', 'pulmonary imaging'],
    department: 'Radiology',
    category: 'Imaging Diagnostics'
  },
  {
    testName: 'Urine Routine & Microscopy',
    aliases: ['urine test', 'urine routine', 'urinalysis', 'urine r/m', 'proteinuria'],
    department: 'Pathology',
    category: 'Clinical Pathology'
  }
];

class AiServiceConnector {
  /**
   * Process a medical report file or sample text
   * Connects to Python FastAPI microservice at FASTAPI_URL (default http://127.0.0.1:8000)
   * Falls back to built-in NLP keyword token extraction if FastAPI is unreachable.
   */
  static async extractTestsFromReport({ filePath, fileBuffer, fileName, fileType, textContent }) {
    const fastApiUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

    try {
      if (textContent) {
        // Send raw text to FastAPI
        const response = await axios.post(`${fastApiUrl}/extract-tests`, {
          text: textContent,
          filename: fileName || 'sample_report.txt'
        }, { timeout: 3000 });

        return response.data;
      }

      if (filePath && fs.existsSync(filePath)) {
        // Send multipart form-data file to FastAPI
        const form = new FormData();
        form.append('file', fs.createReadStream(filePath), { filename: fileName || 'report' });

        const response = await axios.post(`${fastApiUrl}/extract-report-file`, form, {
          headers: form.getHeaders(),
          timeout: 4000
        });

        return response.data;
      }
    } catch (err) {
      console.warn(`[MediQueue AI Service] FastAPI service at ${fastApiUrl} unavailable (${err.message}). Using built-in NLP heuristic fallback.`);
    }

    // Built-in rule-based fallback
    return this.fallbackExtract(textContent || fileName || '');
  }

  /**
   * Deterministic NLP rule-based extractor
   */
  static fallbackExtract(textInput) {
    const normalized = (textInput || '').toLowerCase();
    const detectedTests = [];
    const departmentMap = {};

    for (const item of TEST_CATALOG) {
      const matched = item.aliases.filter(alias => normalized.includes(alias));
      if (matched.length > 0) {
        const testObj = {
          testName: item.testName,
          category: item.category,
          departmentName: item.department,
          confidence: 0.94,
          matchedKeywords: matched
        };
        detectedTests.push(testObj);

        if (!departmentMap[item.department]) {
          departmentMap[item.department] = [];
        }
        departmentMap[item.department].push(item.testName);
      }
    }

    // If no tests matched directly (e.g. blank document or general query), provide default recommended standard panel
    if (detectedTests.length === 0) {
      const defaults = [TEST_CATALOG[0], TEST_CATALOG[1], TEST_CATALOG[2], TEST_CATALOG[3]];
      for (const item of defaults) {
        detectedTests.push({
          testName: item.testName,
          category: item.category,
          departmentName: item.department,
          confidence: 0.88,
          matchedKeywords: ['routine health assessment']
        });
        if (!departmentMap[item.department]) {
          departmentMap[item.department] = [];
        }
        departmentMap[item.department].push(item.testName);
      }
    }

    const departmentMappings = Object.keys(departmentMap).map(dept => ({
      departmentName: dept,
      tests: departmentMap[dept]
    }));

    return {
      status: 'success',
      engine: 'medi-nlp-extractor-v1',
      totalTestsFound: detectedTests.length,
      detectedTests,
      departmentMappings,
      disclaimer: 'PROTOTYPE NOTICE: For appointment and diagnostic routing only. Not for clinical diagnosis or prescription.'
    };
  }
}

module.exports = AiServiceConnector;
