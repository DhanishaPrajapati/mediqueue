import re
import io
from typing import List, Dict, Any
from .department_mapper import map_tests_to_departments

# Medical Diagnostic Test Knowledge Dictionary
TEST_PATTERNS = [
    {
        "testName": "Complete Blood Count (CBC)",
        "category": "Hematology",
        "department": "Pathology",
        "patterns": [
            r"\bcbc\b",
            r"complete\s+blood\s+count",
            r"hemogram",
            r"\bhemoglobin\b",
            r"\bplatelet\s+count\b",
            r"\bwbc\b",
            r"\btlc\b",
            r"\bdlc\b"
        ]
    },
    {
        "testName": "Fasting & Post-Prandial Blood Glucose",
        "category": "Metabolic Screening",
        "department": "Pathology",
        "patterns": [
            r"blood\s+glucose",
            r"fasting\s+blood\s+(sugar|glucose)",
            r"\bfbs\b",
            r"\bppbs\b",
            r"random\s+blood\s+sugar",
            r"\bhba1c\b",
            r"glycated\s+hemoglobin"
        ]
    },
    {
        "testName": "Lipid Profile",
        "category": "Cardiovascular Risk",
        "department": "Biochemistry",
        "patterns": [
            r"lipid\s+profile",
            r"lipid\s+panel",
            r"\bcholesterol\b",
            r"\btriglycerides?\b",
            r"\bhdl\b",
            r"\bldl\b",
            r"\bvldl\b"
        ]
    },
    {
        "testName": "Thyroid Stimulating Hormone (TSH / Thyroid Test)",
        "category": "Endocrine Panel",
        "department": "Endocrinology",
        "patterns": [
            r"thyroid\s+(test|profile|panel|function)",
            r"\btsh\b",
            r"\bt3\b",
            r"\bt4\b",
            r"free\s+t3",
            r"free\s+t4",
            r"thyroxine"
        ]
    },
    {
        "testName": "Liver Function Test (LFT)",
        "category": "Hepatic Function",
        "department": "Biochemistry",
        "patterns": [
            r"liver\s+function\s+test",
            r"\blft\b",
            r"\bsgpt\b",
            r"\bsgot\b",
            r"\balt\b",
            r"\bast\b",
            r"\bbilirubin\b",
            r"alkaline\s+phosphatase"
        ]
    },
    {
        "testName": "Kidney Function Test / Renal Profile (KFT)",
        "category": "Renal Function",
        "department": "Biochemistry",
        "patterns": [
            r"kidney\s+function\s+test",
            r"renal\s+(function|profile|panel)",
            r"\bkft\b",
            r"\brft\b",
            r"\bcreatinine\b",
            r"\bbun\b",
            r"blood\s+urea",
            r"uric\s+acid"
        ]
    },
    {
        "testName": "12-Lead Electrocardiogram (ECG)",
        "category": "Cardiology Diagnostics",
        "department": "Cardiology",
        "patterns": [
            r"\becg\b",
            r"\bekg\b",
            r"electrocardiogram",
            r"heart\s+tracing",
            r"cardiac\s+tracing"
        ]
    },
    {
        "testName": "Chest X-Ray PA View",
        "category": "Diagnostic Radiology",
        "department": "Radiology",
        "patterns": [
            r"chest\s+x-?ray",
            r"x-?ray\s+chest",
            r"\bcxr\b",
            r"radiograph",
            r"pulmonary\s+imaging"
        ]
    },
    {
        "testName": "Urine Routine & Microscopy",
        "category": "Clinical Pathology",
        "department": "Pathology",
        "patterns": [
            r"urine\s+(routine|test|analysis|r/m)",
            r"urinalysis",
            r"urine\s+microscopy"
        ]
    }
]

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract plain text from PDF bytes using pypdf"""
    try:
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in reader.pages:
            extracted = page.extract_text()
            if extracted:
                text += extracted + "\n"
        return text
    except Exception as e:
        # Fallback if binary is simulated or corrupted
        return file_bytes.decode('utf-8', errors='ignore')

def extract_tests_from_text(raw_text: str, filename: str = "report") -> Dict[str, Any]:
    """
    NLP pattern recognition to identify diagnostic tests, assign confidence scores,
    and group by hospital departments.
    """
    normalized_text = raw_text.lower()
    detected_tests = []
    
    for item in TEST_PATTERNS:
        matched_keywords = []
        for pat in item["patterns"]:
            matches = re.findall(pat, normalized_text, re.IGNORECASE)
            if matches:
                # Capture matched string representation
                matched_keywords.append(pat.replace(r"\b", "").replace(r"\s+", " "))

        if matched_keywords:
            confidence = min(0.98, 0.85 + (len(matched_keywords) * 0.04))
            detected_tests.append({
                "testName": item["testName"],
                "category": item["category"],
                "departmentName": item["department"],
                "confidence": round(confidence, 2),
                "matchedKeywords": list(set(matched_keywords))
            })

    # If no specific tests matched (e.g. general prescription slip), provide executive routine panel
    if not detected_tests:
        default_panel = [
            ("Complete Blood Count (CBC)", "Hematology", "Pathology"),
            ("Fasting & Post-Prandial Blood Glucose", "Metabolic Screening", "Pathology"),
            ("Lipid Profile", "Cardiovascular Risk", "Biochemistry"),
            ("Thyroid Stimulating Hormone (TSH / Thyroid Test)", "Endocrine Panel", "Endocrinology")
        ]
        for tname, cat, dept in default_panel:
            detected_tests.append({
                "testName": tname,
                "category": cat,
                "departmentName": dept,
                "confidence": 0.85,
                "matchedKeywords": ["clinical checkup advice"]
            })

    department_mappings = map_tests_to_departments(detected_tests)

    return {
        "status": "success",
        "engine": "fastapi-nlp-extractor-v1",
        "fileName": filename,
        "totalTestsFound": len(detected_tests),
        "detectedTests": detected_tests,
        "departmentMappings": department_mappings,
        "disclaimer": (
            "COLLEGE PROTOTYPE DISCLAIMER: MediQueue diagnostic test extraction is for appointment "
            "and departmental scheduling assistance only. It does NOT diagnose medical conditions, "
            "interpret test results, or formulate treatment recommendations."
        )
    }
