import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { reportService, appointmentService } from '../services/api';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  Sparkles, 
  ShieldAlert, 
  Building2, 
  Calendar, 
  ArrowRight, 
  AlertCircle,
  Stethoscope,
  Clock,
  Layers
} from 'lucide-react';

export default function UploadReportPage() {
  const navigate = useNavigate();

  const [selectedFile, setSelectedFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0); // 0: Idle, 1: OCR, 2: NLP, 3: Department Mapping
  const [error, setError] = useState('');
  const [reportResult, setReportResult] = useState(null);
  const [bookingBatch, setBookingBatch] = useState(false);
  const [batchBookedSuccess, setBatchBookedSuccess] = useState(null);

  const sampleReports = [
    {
      id: 'sample-general',
      title: 'Routine Executive Lab Advice',
      tag: 'General Health',
      tests: ['CBC', 'Blood Glucose', 'Lipid Profile', 'Thyroid Test']
    },
    {
      id: 'sample-cardiac',
      title: 'Cardio-Renal Investigation Order',
      tag: 'Cardiology + Renal',
      tests: ['CBC', 'Lipid Profile', 'KFT (Kidney Panel)', '12-Lead ECG']
    },
    {
      id: 'sample-diabetes',
      title: 'Diabetic & Endocrine Followup Slip',
      tag: 'Diabetes + Hormone',
      tests: ['Fasting Glucose', 'HbA1c', 'Thyroid Panel', 'Urine Routine']
    }
  ];

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleProcessUpload = async (fileToUpload = selectedFile, sampleId = null) => {
    setError('');
    setAnalyzing(true);
    setAnalysisStep(1); // OCR Step

    try {
      const stepTimer1 = setTimeout(() => setAnalysisStep(2), 700); // AI NLP
      const stepTimer2 = setTimeout(() => setAnalysisStep(3), 1400); // Department Mapping

      let res;
      if (sampleId) {
        res = await reportService.analyzeSampleReport(sampleId);
      } else {
        const formData = new FormData();
        formData.append('reportFile', fileToUpload);
        res = await reportService.uploadReport(formData);
      }

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      if (res.data.success) {
        setReportResult(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error processing report document. Ensure valid PDF, JPG, or PNG.');
    } finally {
      setAnalyzing(false);
      setAnalysisStep(0);
    }
  };

  const handleBookAllAppointments = async () => {
    if (!reportResult?.departmentMappings) return;
    setBookingBatch(true);
    setError('');

    try {
      const departmentsToBook = reportResult.departmentMappings.map(mapping => ({
        departmentName: mapping.departmentName,
        tests: mapping.tests,
        preferredSlot: mapping.availableSlots?.[0] || '10:00 AM'
      }));

      const res = await appointmentService.bookMultipleAppointments({
        departmentsToBook,
        preferredDate: new Date().toISOString().split('T')[0],
        symptoms: 'Referred from AI Laboratory Report Extraction'
      });

      if (res.data.success) {
        setBatchBookedSuccess(res.data.appointments);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to batch book department appointments. Please sign in first.');
    } finally {
      setBookingBatch(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Title & Purpose Header */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-tealbrand-700 bg-tealbrand-50 px-3 py-1 rounded-full">
            Intelligent Document & Diagnostic Routing
          </span>
          <h1 className="text-3xl font-black text-slate-900 mt-2">
            Medical Report Diagnostic Extraction
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload your laboratory prescription slip or doctor's order. MediQueue uses OCR and medical NLP to identify requested tests, route them to respective departments, and let you book all appointments in one click.
          </p>
        </div>

        {/* Prototype Disclaimer Banner */}
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4 flex items-start gap-3 text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <strong>Prototype Disclaimer:</strong> MediQueue does not diagnose conditions, interpret blood levels, or prescribe treatment. The AI service performs administrative entity extraction to categorize medical tests into hospital departments for seamless scheduling.
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Upload Zone & Pre-loaded Samples */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            1. Select or Upload Laboratory Document (PDF, JPG, PNG)
          </h3>

          {/* Drag & Drop File Zone */}
          <div className="border-2 border-dashed border-slate-300 hover:border-brand-500 rounded-3xl p-8 text-center bg-slate-50/60 hover:bg-slate-50 transition-colors">
            <input
              type="file"
              id="report-upload-input"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="report-upload-input" className="cursor-pointer space-y-3 block">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto shadow-xs">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div className="text-sm font-bold text-slate-800">
                {selectedFile ? selectedFile.name : 'Click to browse or drop medical report file here'}
              </div>
              <p className="text-xs text-slate-400">
                Supports Adobe PDF, JPG, PNG (Max size: 10MB)
              </p>
            </label>

            {selectedFile && (
              <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleProcessUpload(selectedFile)}
                  disabled={analyzing}
                  className="px-6 py-2.5 bg-gradient-to-r from-brand-600 to-tealbrand-600 hover:from-brand-700 hover:to-tealbrand-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                >
                  {analyzing ? 'Extracting Tests...' : 'Analyze Document with AI'}
                </button>
              </div>
            )}
          </div>

          {/* Quick Evaluator Pre-loaded Sample Slips */}
          <div className="pt-2">
            <span className="text-xs font-semibold text-slate-500 block mb-2">
              Or instantly test with pre-loaded realistic clinical sample slips:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {sampleReports.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleProcessUpload(null, sample.id)}
                  disabled={analyzing}
                  className="p-3.5 rounded-2xl border border-slate-200 hover:border-tealbrand-400 bg-white hover:bg-tealbrand-50/40 text-left transition-all group"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-tealbrand-900">
                    <span className="truncate">{sample.title}</span>
                    <Sparkles className="w-3.5 h-3.5 text-tealbrand-600" />
                  </div>
                  <div className="text-[11px] text-tealbrand-700 font-semibold mt-1">{sample.tag}</div>
                  <div className="text-[10px] text-slate-400 mt-1 truncate">
                    {sample.tests.join(' • ')}
                  </div>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Processing State Indicator */}
        {analyzing && (
          <div className="bg-white rounded-3xl p-8 border border-brand-200 shadow-lg text-center space-y-4 animate-pulse">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 animate-spin" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              {analysisStep === 1 && 'Step 1/3: Optical Character Recognition (OCR Text Parsing)...'}
              {analysisStep === 2 && 'Step 2/3: Medical NLP Entity Recognition & Test Extraction...'}
              {analysisStep === 3 && 'Step 3/3: Mapping Diagnostic Tests to Hospital Outpatient Departments...'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Extracting laboratory terms, identifying investigation protocols, and querying specialist doctor capacities.
            </p>
          </div>
        )}

        {/* Results Showcase: Detected Tests & Department Mappings */}
        {reportResult && !analyzing && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-8">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  AI Test Extraction Complete
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-2">
                  Identified Laboratory Investigations
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Source Document: {reportResult.fileName}</p>
              </div>

              {/* Book All Appointments Button */}
              <button
                onClick={handleBookAllAppointments}
                disabled={bookingBatch || !!batchBookedSuccess}
                className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-tealbrand-600 hover:from-emerald-700 hover:to-tealbrand-700 text-white font-bold text-sm shadow-md shadow-emerald-500/20 transition-all transform active:scale-95 disabled:opacity-50"
              >
                {bookingBatch ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : batchBookedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>All Departments Booked!</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4" />
                    <span>Book All Appointments ({reportResult.departmentMappings?.length} Depts)</span>
                  </>
                )}
              </button>
            </div>

            {/* Batch Booking Success Confirmation */}
            {batchBookedSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-emerald-900 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Success! Created {batchBookedSuccess.length} Coordinated Department Appointments:</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {batchBookedSuccess.map((apt, i) => (
                    <div key={i} className="bg-white p-3 rounded-xl border border-emerald-100 text-xs">
                      <strong>{apt.department?.name}</strong> • Token #{apt.tokenNumber}
                      <div className="text-slate-500">{apt.doctor?.user?.name || 'Physician'} at {apt.slotTime}</div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 text-right">
                  <Link to="/dashboard" className="text-xs font-bold text-emerald-700 underline">
                    View in Patient Dashboard →
                  </Link>
                </div>
              </div>
            )}

            {/* Detected Tests List */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Detected Diagnostic Tests ({reportResult.detectedTests?.length})</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {reportResult.detectedTests?.map((test, index) => (
                  <div key={index} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between">
                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                        ✓
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{test.testName}</div>
                        <div className="text-xs text-slate-500">{test.category}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                      {test.departmentName}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Department Mapping Section */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-brand-600" />
                <span>Department Mapping & Slot Availability</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reportResult.departmentMappings?.map((mapping, idx) => (
                  <div key={idx} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-extrabold text-slate-900 text-base">{mapping.departmentName}</h4>
                        <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded">
                          {mapping.tests.length} Tests
                        </span>
                      </div>

                      <ul className="mt-2 space-y-1 text-xs text-slate-600">
                        {mapping.tests.map((t, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-100 text-xs">
                      <span className="text-slate-400 block mb-1">Available Slots Today:</span>
                      <div className="flex flex-wrap gap-1">
                        {mapping.availableSlots?.map((slot, sIdx) => (
                          <span key={sIdx} className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                            {slot}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
