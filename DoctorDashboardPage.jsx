import React, { useState, useEffect } from 'react';
import { doctorService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Stethoscope, 
  UserCheck, 
  Clock, 
  CheckCircle2, 
  SkipForward, 
  Coffee, 
  AlertCircle, 
  Users, 
  Calendar,
  Volume2
} from 'lucide-react';

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [queue, setQueue] = useState(null);
  const [doctorStatus, setDoctorStatus] = useState('Available');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(loadDashboard, 6000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboard = async () => {
    try {
      const [profRes, aptRes, qRes] = await Promise.all([
        doctorService.getProfile(),
        doctorService.getTodayAppointments(today),
        doctorService.getLiveQueue(today)
      ]);

      if (profRes.data.success) {
        setProfile(profRes.data.doctor);
        setDoctorStatus(profRes.data.doctor.status);
      }
      if (aptRes.data.success) setAppointments(aptRes.data.appointments);
      if (qRes.data.success) setQueue(qRes.data.queue);
    } catch (err) {
      console.error('Error loading doctor dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCallNext = async () => {
    setActionLoading(true);
    setActionMessage('');
    try {
      const res = await doctorService.callNextPatient(today);
      if (res.data.success) {
        setActionMessage(res.data.message);
        setQueue(res.data.queue);
        await loadDashboard();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkCompleted = async () => {
    setActionLoading(true);
    try {
      const res = await doctorService.markCompleted(today);
      if (res.data.success) {
        setActionMessage('Patient consultation completed.');
        setQueue(res.data.queue);
        await loadDashboard();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkSkipped = async (tokenNumber) => {
    setActionLoading(true);
    try {
      const res = await doctorService.markSkipped({ tokenNumber, date: today });
      if (res.data.success) {
        setActionMessage(`Token #${tokenNumber} marked as skipped.`);
        setQueue(res.data.queue);
        await loadDashboard();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await doctorService.updateStatus(newStatus);
      if (res.data.success) {
        setDoctorStatus(newStatus);
        setQueue(res.data.queue);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const waitingPatients = queue?.activeQueue?.filter(p => p.status === 'Waiting') || [];
  const currentInRoom = queue?.activeQueue?.find(p => p.status === 'With Doctor');

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Top Profile & Status Toggle Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-tealbrand-500 text-white flex items-center justify-center font-bold text-xl shadow-md">
              <Stethoscope className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full mb-1">
                <span>Doctor OPD Console</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                {profile?.user?.name || user?.name || 'Dr. Specialist'}
              </h1>
              <p className="text-xs text-slate-500">
                {profile?.department?.name} • Room: {profile?.roomNumber} • Avg Consultation: {profile?.averageConsultationTime || 12} mins
              </p>
            </div>
          </div>

          {/* Doctor Status Radio Toggle: Available / Busy / On Break */}
          <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center gap-1 self-start md:self-center">
            <button
              onClick={() => handleStatusChange('Available')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                doctorStatus === 'Available'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
              <span>Available</span>
            </button>
            <button
              onClick={() => handleStatusChange('Busy')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                doctorStatus === 'Busy'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-200"></span>
              <span>Busy</span>
            </button>
            <button
              onClick={() => handleStatusChange('On Break')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                doctorStatus === 'On Break'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>On Break</span>
            </button>
          </div>
        </div>

        {/* Action Message Banner */}
        {actionMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-emerald-600" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Main Live Queue Calling Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Currently In Room Patient */}
          <div className="lg:col-span-6 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-700">
                <span className="text-xs font-bold uppercase tracking-wider text-tealbrand-400">
                  Currently In Consultation Room
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              </div>

              {currentInRoom ? (
                <div className="my-6 space-y-2">
                  <div className="text-xs text-slate-400">Active Patient:</div>
                  <div className="text-3xl font-black text-white">{currentInRoom.patientName}</div>
                  <div className="inline-block bg-tealbrand-500/20 text-tealbrand-300 text-sm font-black px-3 py-1 rounded-xl border border-tealbrand-500/40">
                    Token #{currentInRoom.tokenNumber}
                  </div>
                  <div className="text-xs text-slate-400 pt-2">
                    Consultation started at {new Date(currentInRoom.consultationStartTime || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ) : (
                <div className="my-10 text-center text-slate-400 space-y-2">
                  <UserCheck className="w-12 h-12 mx-auto text-slate-600" />
                  <div className="text-lg font-bold text-slate-300">Desk Empty / Ready</div>
                  <p className="text-xs text-slate-500">Click "Call Next Patient" to call the waiting token.</p>
                </div>
              )}
            </div>

            {/* Calling Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-700">
              <button
                onClick={handleCallNext}
                disabled={actionLoading || waitingPatients.length === 0}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-brand-500 to-tealbrand-500 hover:from-brand-600 hover:to-tealbrand-600 text-white font-bold text-xs shadow-md transition-all disabled:opacity-40"
              >
                Call Next Patient ({waitingPatients.length} Waiting)
              </button>

              <button
                onClick={handleMarkCompleted}
                disabled={actionLoading || !currentInRoom}
                className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Completed</span>
              </button>
            </div>
          </div>

          {/* Current Waiting Queue List */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Active Waiting Room</h3>
                <span className="text-xs text-slate-400">Patients waiting outside desk</span>
              </div>
              <span className="text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full">
                {waitingPatients.length} Waiting
              </span>
            </div>

            {waitingPatients.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                All waiting patients have been attended to!
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {waitingPatients.map((p, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center font-bold">
                        #{p.tokenNumber}
                      </div>
                      <div>
                        <strong className="text-slate-800 block">{p.patientName}</strong>
                        <span className="text-slate-400 text-[10px]">Position #{p.queuePosition} • Est. {p.estimatedWaitMinutes}m</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleMarkSkipped(p.tokenNumber)}
                        className="px-2 py-1 bg-white hover:bg-rose-50 border border-slate-200 text-rose-600 rounded-lg text-[11px] font-semibold"
                        title="Mark skipped if patient is absent"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Today's Full Schedule Table */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Today's Appointment Roster ({today})</h3>
              <p className="text-xs text-slate-500">Complete list of registered consultation tokens for today</p>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full font-bold">
              {appointments.length} Total
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 rounded-l-xl">Token</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Slot Time</th>
                  <th className="py-3 px-4">Symptoms / Investigation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {appointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-black text-brand-600">#{apt.tokenNumber}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{apt.patient?.user?.name || 'Walk-in Patient'}</td>
                    <td className="py-3.5 px-4">{apt.slotTime}</td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">{apt.symptoms}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                        apt.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                        apt.status === 'With Doctor' ? 'bg-amber-100 text-amber-800' :
                        apt.status === 'Skipped' ? 'bg-rose-100 text-rose-800' :
                        'bg-sky-100 text-sky-800'
                      }`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {apt.status === 'In Queue' && (
                        <button
                          onClick={() => handleMarkSkipped(apt.tokenNumber)}
                          className="text-xs text-rose-600 hover:underline font-semibold"
                        >
                          Mark Absent
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
