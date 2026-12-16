import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Activity, 
  Clock, 
  Calendar, 
  FileText, 
  ArrowRight, 
  ShieldCheck, 
  Users, 
  CheckCircle2, 
  Sparkles,
  Zap,
  Building2
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-gradient-to-b from-sky-50/70 via-white to-slate-50">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.sky.100),white)] opacity-70" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column: Headlines & Call to Actions */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 text-xs font-semibold">
                <Sparkles className="w-4 h-4 text-brand-600" />
                <span>Next-Generation Healthcare Queueing System</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.1]">
                Less Waiting. <br />
                <span className="bg-gradient-to-r from-brand-600 via-tealbrand-600 to-sky-700 bg-clip-text text-transparent">
                  Smarter Healthcare.
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                Eliminate crowded waiting rooms. MediQueue coordinates doctor appointments, provides live visual queue progression with predictive wait times, and uses AI to extract diagnostic tests from medical reports for multi-department bookings.
              </p>

              {/* Three Mandatory Primary Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link
                  to="/appointments"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white font-bold shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 transition-all transform active:scale-95"
                >
                  <Calendar className="w-5 h-5" />
                  <span>Book Appointment</span>
                </Link>

                <Link
                  to="/live-queue"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-100/80 text-slate-800 font-bold border border-slate-200 shadow-sm transition-all"
                >
                  <Clock className="w-5 h-5 text-tealbrand-600" />
                  <span>Check Queue</span>
                </Link>

                <Link
                  to="/upload-report"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-tealbrand-50 hover:bg-tealbrand-100 text-tealbrand-800 font-bold border border-tealbrand-200 transition-all"
                >
                  <FileText className="w-5 h-5 text-tealbrand-700" />
                  <span>Upload Report</span>
                </Link>
              </div>

              {/* Trust & Academic Note */}
              <div className="pt-4 flex items-center justify-center lg:justify-start gap-4 text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Zero Physical Waiting</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>AI Test Categorization</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Live Queue Telemetry</span>
                </div>
              </div>
            </div>

            {/* Right Column: Live Interactive Prototype Card */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200/90">
                
                {/* Status Bar */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Live OPD Demo</span>
                  </div>
                  <span className="text-xs font-semibold bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full">
                    Pathology OPD
                  </span>
                </div>

                {/* Queue Summary Preview */}
                <div className="my-5 bg-gradient-to-br from-brand-500 to-tealbrand-600 rounded-2xl p-5 text-white">
                  <div className="text-xs font-medium text-brand-100">Currently Serving</div>
                  <div className="text-3xl font-black mt-1">Token #1</div>
                  <div className="text-xs text-brand-100 mt-0.5">With Dr. Sarah Smith • Room 102</div>

                  <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-brand-100 block">Your Token</span>
                      <strong className="text-sm font-bold">#3 (John Doe)</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-brand-100 block">Estimated Wait</span>
                      <strong className="text-sm font-bold text-tealbrand-200">~20 mins</strong>
                    </div>
                  </div>
                </div>

                {/* Simulated Pipeline Chain */}
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Token #1 • Michael Brown</span>
                    <span className="text-amber-700 bg-amber-100 px-2 py-0.5 rounded font-bold">In Room</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Token #2 • Emily Watson</span>
                    <span className="text-slate-500">Next Up (10m)</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-between text-brand-900 font-bold">
                    <span>Token #3 • You (John Doe)</span>
                    <span className="bg-brand-600 text-white px-2 py-0.5 rounded">2 Patients Ahead</span>
                  </div>
                </div>

                <div className="mt-5">
                  <Link
                    to="/live-queue"
                    className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 py-2"
                  >
                    <span>Open Full Interactive Queue View</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Designed For Modern Hospitals</h2>
            <p className="text-3xl font-extrabold text-slate-900">How MediQueue Optimizes Patient Flow</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Feature 1 */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 hover:border-brand-200 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mb-6">
                <Clock className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Predictive Wait-Time Engine</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Calculates precise arrival times based on patients ahead, individual doctor consultation pace, and current clinical status (Available, Busy, or Break).
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 hover:border-tealbrand-200 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-tealbrand-100 text-tealbrand-600 flex items-center justify-center mb-6">
                <FileText className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">AI Diagnostic Test Extraction</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Upload PDFs or prescription photos. Our NLP pipeline recognizes ordered tests (CBC, Glucose, Lipid, Thyroid) and automatically routes them to relevant departments.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 hover:border-sky-200 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mb-6">
                <Users className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Multi-Department Booking</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Batch schedule appointments across Pathology, Biochemistry, and Endocrinology with coordinated slots, eliminating separate booking queues.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* College Project Disclaimer Banner */}
      <section className="bg-slate-900 text-slate-300 py-8 px-4">
        <div className="max-w-4xl mx-auto flex items-start gap-4 p-4 rounded-2xl bg-slate-800/80 border border-slate-700">
          <ShieldCheck className="w-6 h-6 text-brand-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm space-y-1">
            <strong className="text-white block font-semibold">MediQueue Prototype Notice:</strong>
            <p className="text-slate-400 leading-relaxed">
              This system is an academic software prototype developed to demonstrate automated queue management, doctor scheduling, and OCR/NLP diagnostic test routing. It does not provide medical advice, diagnosis, or clinical treatment recommendations.
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
