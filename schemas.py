from pydantic import BaseModel, Field
from typing import List, Optional

class ExtractTextRequest(BaseModel):
    text: str
    filename: Optional[str] = "medical_report.txt"

class DetectedTestItem(BaseModel):
    testName: str
    category: str
    departmentName: str
    confidence: float
    matchedKeywords: List[str] = []

class DepartmentMappingItem(BaseModel):
    departmentName: str
    departmentCode: Optional[str] = ""
    tests: List[str] = []

class ExtractionResponse(BaseModel):
    status: str
    engine: str = "fastapi-nlp-extractor-v1"
    fileName: Optional[str] = ""
    totalTestsFound: int
    detectedTests: List[DetectedTestItem]
    departmentMappings: List[DepartmentMappingItem]
    disclaimer: str = (
        "COLLEGE PROTOTYPE DISCLAIMER: MediQueue diagnostic test extraction is for appointment "
        "and departmental scheduling assistance only. It does NOT diagnose medical conditions, "
        "interpret test results, or formulate treatment recommendations."
    )
