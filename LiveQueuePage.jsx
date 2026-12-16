import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { queueService, appointmentService } from '../services/api';
import VisualQueue from '../components/VisualQueue';
import { 
  Clock, 
  RotateCcw, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Info,
  Calendar,
  Building2,
  Stethoscope,
  Volume2
} from 'lucide-react';

export default function LiveQueuePage() {
  const [searchParams] = useSearchParams();
  const appointmentIdParam = searchParams.get('appointmentId');

  const [myAppointments, setMyAppointments] = useState([]);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(appointmentIdParam || '');
  const [queueStatus, setQueueStatus] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [notificationMsg, setNotificationMsg] = useState('');

  // 1. Load patient's active appointments if no ID specified
  useEffect(() => {
    loadAppointments();
  }, []);

  // 2. Fetch live queue when selectedAppointmentId changes
  useEffect(() => {
    if (selectedAppointmentId) {
      fetchQueueStatus(selectedAppointmentId);
    }
  }, [selectedAppointmentId]);

  // 3. Periodic polling for live real-time simulation updates
  useEffect(() => {
    if (!autoSync || !selectedAppointmentId) return;
    const interval = setInterval(() => {
      fetchQueueStatus(selectedAppointmentId, true);
    }, 5000);
    return () => clearInterval(interval);
  }, [autoSync, selectedAppointmentId]);

  const loadAppointments = async () => {
    try {
      const res = await appointmentService.getMyAppointments();
      if (res.data.success && res.data.appointments.length > 0) {
        setMyAppointments(res.data.appointments);
        if (!selectedAppointmentId) {
          setSelectedAppointmentId(res.data.appointments[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchQueueStatus = async (id, isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const res = await queueService.getMyQueueStatus(id);
      if (res.data.success) {
        setQueueStatus(res.data.queueStatus);
        setAppointment(res.data.appointment);

        // Check if patient is now next in line
        if (res.data.queueStatus?.patientsAhead === 0) {
          setNotificationMsg('🔔 Attention: You are next in line! Please proceed to the consultation room.');
        } else {
          setNotificationMsg('');
        }
      }
    } catch (err) {
      console.error('Failed to load queue status:', err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  // Real-Time Queue Advancement Simulation
  const handleSimulateQueueStep = async () => {
    if (!appointment?.doctor?._id) return;
    setIsSimulating(true);
    try {
      await queueService.simulateAdvance(appointment.doctor._id, appointment.date);
      // Immediately refresh patient queue status
      await fetchQueueStatus(selectedAppointmentId);
    } catch (err) {
      console.error('Simulation advance error:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tealbrand-50 text-tealbrand-800 text-xs font-bold mb-1">
              <span className="w-2 h-2 rounded-full bg-tealbrand-500 animate-pulse"></span>
              <span>Live Outpatient Queue Tracker</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Live Queue Status & Position
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Real-time synchronization with hospital outpatient calling system
            </p>
          </div>

          {/* Appointment Selector if multiple */}
          {myAppointments.length > 1 && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Appointment:</label>
              <select
                value={selectedAppointmentId}
                onChange={(e) => setSelectedAppointmentId(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
              >
                {myAppointments.map((apt) => (
                  <option key={apt._id} value={apt._id}>
                    Token #{apt.tokenNumber} - {apt.doctor?.user?.name || 'Doctor'} ({apt.department?.name})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Turn Alert Chime Banner */}
        {notificationMsg && (
          <div className="bg-gradient-to-r from-emerald-600 to-tealbrand-600 text-white rounded-2xl p-4 shadow-lg shadow-emerald-500/20 flex items-center justify-between animate-bounce">
            <div className="flex items-center gap-3">
              <Volume2 className="w-6 h-6 animate-pulse" />
              <span className="text-sm font-black">{notificationMsg}</span>
            </div>
            <span className="text-xs bg-white text-emerald-800 font-bold px-3 py-1 rounded-full">
              Room: {appointment?.doctor?.roomNumber || 'Room 102'}
            </span>
          </div>
        )}

        {/* Visual Queue Component */}
        {loading && !queueStatus ? (
          <div className="bg-white rounded-3xl p-12 text-center text-slate-400 font-medium border border-slate-200">
            Synchronizing live queue stream...
          </div>
        ) : (
          <VisualQueue
            queueData={queueStatus}
            onSimulateAdvance={handleSimulateQueueStep}
            isSimulating={isSimulating}
          />
        )}

        {/* Wait-Time Prediction Formula Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Predictive Wait-Time Formula Breakdown
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Modular ML-Ready Engine</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-xs text-slate-500 font-semibold block">Active Formula:</span>
              <div className="text-sm font-mono font-bold text-brand-700 mt-1">
                Estimated Wait = Ahead × Avg Consultation Time
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Linear queueing model with dynamic status modifiers (+15m on doctor break).
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-xs text-slate-500 font-semibold block">Calculation Variables:</span>
              <div className="text-xs font-semibold text-slate-700 space-y-1 mt-1">
                <div>• Patients Ahead: <strong>{queueStatus?.patientsAhead ?? 0}</strong></div>
                <div>• Doctor Consultation Pace: <strong>~{queueStatus?.prediction?.averageConsultationTime ?? 12} mins</strong></div>
                <div>• Status Modifier: <strong>+{queueStatus?.prediction?.statusModifierMinutes ?? 0} mins</strong></div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-brand-50 border border-brand-100 flex flex-col justify-between">
              <div>
                <span className="text-xs text-brand-700 font-semibold block">Estimated Wait Result:</span>
                <div className="text-2xl font-black text-brand-900 mt-1">
                  {queueStatus?.prediction?.formattedWaitTime || `${queueStatus?.estimatedWaitMinutes || 0} mins`}
                </div>
              </div>
              <div className="text-[10px] text-brand-600">
                Confidence factor: High (Heuristic v1.0)
              </div>
            </div>

          </div>

          {/* Quick Reschedule Link */}
          {appointment && (
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Running late or cannot make this slot?</span>
              <Link
                to={`/reschedule?appointmentId=${appointment._id}`}
                className="inline-flex items-center gap-1.5 font-bold text-brand-600 hover:text-brand-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reschedule Appointment Slot</span>
              </Link>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
