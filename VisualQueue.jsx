import React from 'react';
import { User, Stethoscope, ArrowDown, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export default function VisualQueue({ queueData, onSimulateAdvance, isSimulating }) {
  if (!queueData) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500">
        No active queue data loaded yet.
      </div>
    );
  }

  const {
    doctorName,
    departmentName,
    currentToken,
    currentPatient,
    patientsAhead,
    estimatedWaitMinutes,
    appointmentStatus,
    doctorStatus,
    visualNodes = []
  } = queueData;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
      
      {/* Header & Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
            Real-Time Queue Telemetry
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2 flex items-center gap-2">
            <span>{departmentName} OPD Queue</span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
              doctorStatus === 'Available' ? 'bg-emerald-100 text-emerald-800' :
              doctorStatus === 'Busy' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
            }`}>
              Doctor: {doctorStatus}
            </span>
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">Attending Specialist: <strong className="text-slate-700">{doctorName}</strong></p>
        </div>

        {/* Live Simulation Advance Button */}
        {onSimulateAdvance && (
          <button
            onClick={onSimulateAdvance}
            disabled={isSimulating}
            className="flex items-center gap-2 bg-gradient-to-r from-tealbrand-600 to-brand-600 hover:from-tealbrand-700 hover:to-brand-700 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all transform active:scale-95 disabled:opacity-50"
            title="Simulate doctor finishing consultation and calling next patient"
          >
            <Clock className="w-4 h-4 animate-spin" style={{ animationDuration: isSimulating ? '1s' : '0s' }} />
            <span>{isSimulating ? 'Advancing Queue...' : 'Simulate Live Queue Step'}</span>
          </button>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">
        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 text-center">
          <span className="text-xs text-slate-500 font-medium">Currently Serving</span>
          <div className="text-2xl font-black text-brand-700 mt-1">
            Token #{currentToken || '-'}
          </div>
          <span className="text-[11px] text-slate-400 truncate block mt-0.5">{currentPatient || 'None'}</span>
        </div>

        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 text-center">
          <span className="text-xs text-slate-500 font-medium">Patients Ahead</span>
          <div className="text-2xl font-black text-slate-800 mt-1">
            {patientsAhead}
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">in waiting room</span>
        </div>

        <div className="bg-brand-50/50 rounded-2xl p-4 border border-brand-100/70 text-center">
          <span className="text-xs text-brand-700 font-medium">Est. Wait Time</span>
          <div className="text-2xl font-black text-brand-600 mt-1">
            {estimatedWaitMinutes === 0 ? 'Next Up!' : `~${estimatedWaitMinutes}m`}
          </div>
          <span className="text-[11px] text-brand-500 block mt-0.5">formula: ahead × avg_time</span>
        </div>

        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 text-center">
          <span className="text-xs text-slate-500 font-medium">Your Status</span>
          <div className="text-sm font-bold text-slate-800 mt-2 flex items-center justify-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-tealbrand-500 animate-pulse"></span>
            <span>{appointmentStatus || 'In Queue'}</span>
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">Live syncing</span>
        </div>
      </div>

      {/* Visual Queue Pipeline:
          You
           ↓
        Patient 1
           ↓
        Patient 2
           ↓
        Patient 3
           ↓
        Doctor (Consultation Room)
      */}
      <div className="my-8">
        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>Visual Queue Pipeline</span>
          <span className="text-xs text-slate-400 font-normal">(Flowing downward toward Doctor)</span>
        </h4>

        <div className="flex flex-col items-center max-w-md mx-auto py-2">
          
          {/* 1. YOU */}
          <div className="w-full bg-gradient-to-r from-brand-600 to-tealbrand-600 text-white rounded-2xl p-4 shadow-lg shadow-brand-500/20 border-2 border-brand-300 pulse-glow flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-black text-white">
                YOU
              </div>
              <div>
                <div className="text-sm font-bold">You (Your Position)</div>
                <div className="text-xs text-brand-100">
                  {patientsAhead === 0 ? 'You are next in line!' : `${patientsAhead} patient${patientsAhead > 1 ? 's' : ''} ahead of you`}
                </div>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-extrabold">
                {estimatedWaitMinutes === 0 ? 'READY' : `~${estimatedWaitMinutes} mins`}
              </span>
            </div>
          </div>

          {/* Arrow */}
          <div className="py-2 text-brand-400 flex flex-col items-center">
            <div className="h-4 w-0.5 bg-brand-200"></div>
            <ArrowDown className="w-5 h-5 -mt-1" />
          </div>

          {/* 2. PATIENTS AHEAD LIST */}
          {patientsAhead > 0 ? (
            Array.from({ length: Math.min(patientsAhead, 3) }).map((_, index) => (
              <React.Fragment key={index}>
                <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between text-slate-700 hover:bg-slate-100/80 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center font-bold text-xs text-slate-600">
                      #{index + 1}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">Patient {index + 1}</div>
                      <div className="text-xs text-slate-400">Waiting for turn • Token active</div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                    Waiting Ahead
                  </span>
                </div>

                <div className="py-2 text-slate-400 flex flex-col items-center">
                  <div className="h-4 w-0.5 bg-slate-200"></div>
                  <ArrowDown className="w-5 h-5 -mt-1" />
                </div>
              </React.Fragment>
            ))
          ) : (
            <div className="w-full bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-center text-xs font-semibold text-emerald-800 my-1">
              ✨ No patients ahead! The consultation room is ready for you.
            </div>
          )}

          {/* 3. CURRENT PATIENT (If different from You) */}
          {currentToken > 0 && (
            <>
              <div className="w-full bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between text-amber-900">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-200 text-amber-800 flex items-center justify-center font-bold text-xs">
                    NOW
                  </div>
                  <div>
                    <div className="text-sm font-bold">Current Patient in Room</div>
                    <div className="text-xs text-amber-700">{currentPatient || `Token #${currentToken}`}</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  With Doctor
                </span>
              </div>

              <div className="py-2 text-slate-400 flex flex-col items-center">
                <div className="h-4 w-0.5 bg-slate-200"></div>
                <ArrowDown className="w-5 h-5 -mt-1" />
              </div>
            </>
          )}

          {/* 4. DOCTOR / CONSULTATION ROOM */}
          <div className="w-full bg-slate-900 text-white rounded-2xl p-4 shadow-md flex items-center justify-between border border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tealbrand-500/20 text-tealbrand-400 flex items-center justify-center">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold">{doctorName}</div>
                <div className="text-xs text-slate-400">Consultation Room • {departmentName}</div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800/50">
                Active Desk
              </span>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
