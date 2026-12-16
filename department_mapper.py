"""
Department Mapping Rules for MediQueue
Associates laboratory and diagnostic tests with corresponding hospital departments
"""

DEPARTMENT_DEFINITIONS = {
    "Pathology": {
        "code": "PATH",
        "keywords": ["cbc", "complete blood count", "hemoglobin", "wbc", "platelet", "rbc", "hematocrit", "tlc", "dlc", "blood glucose", "glucose", "fbs", "ppbs", "urine routine", "urinalysis"],
        "description": "Hematology, cytology, routine urine and clinical blood screening"
    },
    "Biochemistry": {
        "code": "BIOCHEM",
        "keywords": ["lipid profile", "cholesterol", "triglycerides", "hdl", "ldl", "vldl", "lft", "liver function", "sgpt", "sgot", "alt", "ast", "bilirubin", "kft", "renal function", "creatinine", "urea", "bun", "uric acid"],
        "description": "Metabolic, lipid panels, liver function, and renal biochemical profiles"
    },
    "Endocrinology": {
        "code": "ENDO",
        "keywords": ["thyroid", "tsh", "t3", "t4", "free t3", "free t4", "thyroid profile", "hba1c", "insulin", "cortisol", "prolactin"],
        "description": "Hormone evaluations, thyroid disorder management, diabetes specialty"
    },
    "Cardiology": {
        "code": "CARDIO",
        "keywords": ["ecg", "ekg", "electrocardiogram", "echocardiogram", "echo", "troponin", "holter"],
        "description": "Cardiac diagnostics, electrophysiology, and non-invasive vascular tests"
    },
    "Radiology": {
        "code": "RAD",
        "keywords": ["chest x-ray", "x-ray", "radiograph", "cxr", "ultrasound", "sonography", "ct scan", "mri"],
        "description": "Diagnostic medical imaging, radiography, and ultrasound evaluations"
    }
}

def map_tests_to_departments(detected_tests: list) -> list:
    """
    Groups a list of detected test objects by their target department.
    """
    dept_map = {}

    for test in detected_tests:
        dept_name = test.get("departmentName", "Pathology")
        if dept_name not in dept_map:
            dept_map[dept_name] = []
        if test["testName"] not in dept_map[dept_name]:
            dept_map[dept_name].append(test["testName"])

    mappings = []
    for dept_name, tests in dept_map.items():
        code = DEPARTMENT_DEFINITIONS.get(dept_name, {}).get("code", "DEPT")
        mappings.append({
            "departmentName": dept_name,
            "departmentCode": code,
            "tests": tests
        })

    return mappings
