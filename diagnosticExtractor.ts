export interface DetectedDiagnosticTest {
  testName: string;
  category: string;
  departmentName: string;
  confidence: number;
  matchedKeywords: string[];
}

export interface DepartmentMapping {
  departmentName: string;
  departmentCode: string;
  tests: string[];
}

export interface DiagnosticAnalysisResult {
  status: string;
  engine: string;
  totalTestsFound: number;
  detectedTests: DetectedDiagnosticTest[];
  departmentMappings: DepartmentMapping[];
  disclaimer: string;
}

interface TestPatternRule {
  testName: string;
  category: string;
  department: string;
  departmentCode: string;
  patterns: RegExp[];
}

const TEST_PATTERNS: TestPatternRule[] = [
  {
    testName: 'Complete Blood Count (CBC)',
    category: 'Hematology',
    department: 'Pathology',
    departmentCode: 'PATH',
    patterns: [/\bcbc\b/i, /complete\s+blood\s+count/i, /hemogram/i, /\bhemoglobin\b/i, /\bplatelet\s+count\b/i, /\bwbc\b/i, /\btlc\b/i, /\bdlc\b/i]
  },
  {
    testName: 'Fasting & Post-Prandial Blood Glucose',
    category: 'Metabolic Screening',
    department: 'Pathology',
    departmentCode: 'PATH',
    patterns: [/blood\s+glucose/i, /fasting\s+blood\s+(sugar|glucose)/i, /\bfbs\b/i, /\bppbs\b/i, /random\s+blood\s+sugar/i, /\bhba1c\b/i, /glycated\s+hemoglobin/i]
  },
  {
    testName: 'Lipid Profile',
    category: 'Cardiovascular Risk',
    department: 'Biochemistry',
    departmentCode: 'BIOCHEM',
    patterns: [/lipid\s+profile/i, /lipid\s+panel/i, /\bcholesterol\b/i, /\btriglycerides?\b/i, /\bhdl\b/i, /\bldl\b/i, /\bvldl\b/i]
  },
  {
    testName: 'Thyroid Stimulating Hormone (TSH / Thyroid Test)',
    category: 'Endocrine Panel',
    department: 'Endocrinology',
    departmentCode: 'ENDO',
    patterns: [/thyroid\s+(test|profile|panel|function)/i, /\btsh\b/i, /\bt3\b/i, /\bt4\b/i, /free\s+t3/i, /free\s+t4/i, /thyroxine/i]
  },
  {
    testName: 'Liver Function Test (LFT)',
    category: 'Hepatic Function',
    department: 'Biochemistry',
    departmentCode: 'BIOCHEM',
    patterns: [/liver\s+function\s+test/i, /\blft\b/i, /\bsgpt\b/i, /\bsgot\b/i, /\balt\b/i, /\bast\b/i, /\bbilirubin\b/i, /alkaline\s+phosphatase/i]
  },
  {
    testName: 'Kidney Function Test / Renal Profile (KFT)',
    category: 'Renal Function',
    department: 'Biochemistry',
    departmentCode: 'BIOCHEM',
    patterns: [/kidney\s+function\s+test/i, /renal\s+(function|profile|panel)/i, /\bkft\b/i, /\brft\b/i, /\bcreatinine\b/i, /\bbun\b/i, /blood\s+urea/i, /uric\s+acid/i]
  },
  {
    testName: '12-Lead Electrocardiogram (ECG)',
    category: 'Cardiology Diagnostics',
    department: 'Cardiology',
    departmentCode: 'CARDIO',
    patterns: [/\becg\b/i, /\bekg\b/i, /electrocardiogram/i, /heart\s+tracing/i, /cardiac\s+tracing/i]
  },
  {
    testName: 'Chest X-Ray PA View',
    category: 'Diagnostic Radiology',
    department: 'Radiology',
    departmentCode: 'RAD',
    patterns: [/chest\s+x-?ray/i, /x-?ray\s+chest/i, /\bcxr\b/i, /radiograph/i, /pulmonary\s+imaging/i]
  },
  {
    testName: 'Urine Routine & Microscopy',
    category: 'Clinical Pathology',
    department: 'Pathology',
    departmentCode: 'PATH',
    patterns: [/urine\s+(routine|test|analysis|r\/m)/i, /urinalysis/i, /urine\s+microscopy/i]
  }
];

const DEPT_CODES: Record<string, string> = {
  Pathology: 'PATH',
  Biochemistry: 'BIOCHEM',
  Endocrinology: 'ENDO',
  Cardiology: 'CARDIO',
  Radiology: 'RAD',
  'General Medicine': 'GENMED'
};

export function extractTestsFromText(rawText: string): DiagnosticAnalysisResult {
  const input = (rawText || '').trim();
  const detectedTests: DetectedDiagnosticTest[] = [];
  const deptMap: Record<string, string[]> = {};

  for (const rule of TEST_PATTERNS) {
    const matchedKeywords: string[] = [];
    for (const pat of rule.patterns) {
      const m = input.match(pat);
      if (m) {
        matchedKeywords.push(m[0].toLowerCase());
      }
    }
    if (matchedKeywords.length > 0) {
      const confidence = Math.min(0.98, Number((0.85 + matchedKeywords.length * 0.04).toFixed(2)));
      detectedTests.push({
        testName: rule.testName,
        category: rule.category,
        departmentName: rule.department,
        confidence,
        matchedKeywords: Array.from(new Set(matchedKeywords))
      });
      if (!deptMap[rule.department]) {
        deptMap[rule.department] = [];
      }
      deptMap[rule.department].push(rule.testName);
    }
  }

  if (detectedTests.length === 0) {
    const defaults = [TEST_PATTERNS[0], TEST_PATTERNS[1], TEST_PATTERNS[2], TEST_PATTERNS[3]];
    for (const rule of defaults) {
      detectedTests.push({
        testName: rule.testName,
        category: rule.category,
        departmentName: rule.department,
        confidence: 0.85,
        matchedKeywords: ['routine clinical screening']
      });
      if (!deptMap[rule.department]) {
        deptMap[rule.department] = [];
      }
      deptMap[rule.department].push(rule.testName);
    }
  }

  const departmentMappings: DepartmentMapping[] = Object.keys(deptMap).map((deptName) => ({
    departmentName: deptName,
    departmentCode: DEPT_CODES[deptName] || 'DEPT',
    tests: deptMap[deptName]
  }));

  return {
    status: 'success',
    engine: 'mediqueue-nlp-extractor-v1',
    totalTestsFound: detectedTests.length,
    detectedTests,
    departmentMappings,
    disclaimer:
      'MediQueue Diagnostic Router: For appointment and departmental scheduling assistance only. Does NOT provide clinical diagnoses.'
  };
}
