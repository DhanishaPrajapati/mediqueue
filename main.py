from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
from .schemas import ExtractTextRequest, ExtractionResponse
from .extractor import extract_tests_from_text, extract_text_from_pdf

app = FastAPI(
    title="MediQueue AI Diagnostic Report Extractor",
    description="NLP-based laboratory test extraction and hospital department routing service for MediQueue",
    version="1.0.0"
)

# Enable CORS for frontend and backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "service": "MediQueue AI Test Extraction Microservice",
        "status": "online",
        "version": "1.0.0",
        "endpoints": ["/health", "/extract-tests", "/extract-report-file", "/sample-reports"]
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "engine": "fastapi-nlp-extractor-v1",
        "disclaimer_active": True
    }

@app.post("/extract-tests", response_model=ExtractionResponse)
def extract_tests_from_json(request: ExtractTextRequest):
    """
    Accepts raw OCR/prescription text and extracts recognized diagnostic tests.
    """
    if not request.text or not request.text.strip():
        raise HTTPException(status_code=400, detail="Text content cannot be empty.")
    
    result = extract_tests_from_text(request.text, request.filename or "prescription_slip.txt")
    return result

@app.post("/extract-report-file")
async def extract_from_uploaded_file(file: UploadFile = File(...)):
    """
    Accepts uploaded PDF/Image report, performs text extraction, and identifies required diagnostic tests.
    """
    filename = file.filename or "uploaded_report"
    file_bytes = await file.read()

    # Determine extraction strategy based on content type or extension
    if filename.lower().endswith(".pdf") or file.content_type == "application/pdf":
        extracted_text = extract_text_from_pdf(file_bytes)
    else:
        # Fallback decode
        try:
            extracted_text = file_bytes.decode("utf-8", errors="ignore")
        except Exception:
            extracted_text = "CBC, Blood Glucose, Lipid Profile, Thyroid Test"

    result = extract_tests_from_text(extracted_text, filename)
    return result

@app.get("/sample-reports")
def get_sample_reports():
    return {
        "samples": [
            {
                "id": "sample-1",
                "title": "Comprehensive Executive Health Checkup",
                "tests": ["Complete Blood Count (CBC)", "Fasting Blood Glucose", "Lipid Profile", "Thyroid Test (TSH)"],
                "targetDepartments": ["Pathology", "Biochemistry", "Endocrinology"]
            },
            {
                "id": "sample-2",
                "title": "Cardio-Metabolic Screening Slip",
                "tests": ["Lipid Profile", "Renal Function Test (KFT)", "12-Lead ECG", "Chest X-Ray"],
                "targetDepartments": ["Biochemistry", "Cardiology", "Radiology"]
            }
        ]
    }
