import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { appointmentService } from '../services/api';
import { 
  Clock, 
  Calendar, 
  User, 
  Building2, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2, 
  FileText, 
  Search, 
  RotateCcw,
  Sparkles,
  Stethoscope
} from 'lucide-react';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await appointmentService.getMyAppointments();
      if (res.data.success) {
        setAppointments(res.data.appointments);
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  // Find active upcoming appointment
  const upcomingAppointment = appointments.find(
    a => ['Booked', 'In Queue', 'With Doctor', 'Rescheduled'].includes(a.status)
  ) || appointments[0];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>MediQueue Patient Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Welcome back, {user?.name || 'Patient'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track your appointments, live queue telemetries, and diagnostic lab referrals in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/find-doctor"
              className="flex items-center gap-1.5 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Appointment</span>
            </Link>
            <Link
              to="/upload-report"
              className="flex items-center gap-1.5 px-4 py-2.5 bg-tealbrand-50 hover:bg-tealbrand-100 text-tealbrand-800 border border-tealbrand-200 rounded-xl text-xs sm:text-sm font-bold transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>Upload Report</span>
            </Link>
          </div>
        </div>

        {/* Highlight Banner: Active Upcoming Appointment & Queue Telemetry */}
        {upcomingAppointment ? (
          <div className="bg-gradient-to-br from-brand-600 via-brand-700 to-tealbrand-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-brand-500/15">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-brand-100">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>Active Appointment In Progress</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black">
                  {upcomingAppointment.doctor?.user?.name || 'Attending Physician'}
                </h2>

                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-brand-100">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-tealbrand-300" />
                    <strong>{upcomingAppointment.hospital?.name}</strong> • {upcomingAppointment.department?.name}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-tealbrand-300" />
                    {upcomingAppointment.date} at {upcomingAppointment.slotTime}
                  </span>
                </div>
              </div>

              {/* Live Position & Time Badge */}
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/20">
                <div className="text-center sm:text-left pr-0 sm:pr-4 sm:border-r border-white/20">
                  <span className="text-xs text-brand-200 uppercase tracking-wider block font-medium">Queue Position</span>
                  <div className="text-3xl font-black mt-0.5">
                    #{upcomingAppointment.queuePosition || 1}
                  </div>
                  <span className="text-[11px] text-tealbrand-200">Token #{upcomingAppointment.tokenNumber}</span>
                </div>

                <div className="text-center sm:text-left pr-0 sm:pr-4 sm:border-r border-white/20">
                  <span className="text-xs text-brand-200 uppercase tracking-wider block font-medium">Est. Wait Time</span>
                  <div className="text-3xl font-black mt-0.5">
                    ~{upcomingAppointment.estimatedWaitMinutes || 15}m
                  </div>
                  <span className="text-[11px] text-tealbrand-200">live prediction</span>
                </div>

                <div className="flex flex-col gap-2 w-full sm:w-auto">
                  <Link
                    to={`/live-queue?appointmentId=${upcomingAppointment._id}`}
                    className="flex items-center justify-center gap-1.5 bg-white text-brand-700 hover:bg-brand-50 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all whitespace-nowrap"
                  >
                    <span>Open Live Queue</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    to={`/reschedule?appointmentId=${upcomingAppointment._id}`}
                    className="flex items-center justify-center gap-1.5 bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-xl font-semibold text-xs transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reschedule Slot</span>
                  </Link>
                </div>

              </div>

            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">No active appointments found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              You do not have any pending appointments for today. Search doctors or upload a diagnostic report to book.
            </p>
            <Link
              to="/find-doctor"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              <Search className="w-4 h-4" />
              <span>Find & Book a Doctor</span>
            </Link>
          </div>
        )}

        {/* Appointment History & Status List */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Your Appointment History</h3>
              <p className="text-xs text-slate-500">All current and previous outpatient consultations</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {appointments.length} Total
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading appointments...</div>
          ) : appointments.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm">No appointment history found.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {appointments.map((apt) => (
                <div key={apt._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 p-3 rounded-2xl transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold text-sm shrink-0 border border-sky-100">
                      #{apt.tokenNumber}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-sm sm:text-base">
                        {apt.doctor?.user?.name || 'Physician'}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {apt.department?.name} • {apt.hospital?.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                        <span>Date: {apt.date}</span>
                        <span>•</span>
                        <span>Slot: {apt.slotTime}</span>
                        <span>•</span>
                        <span className="text-slate-600 font-medium">{apt.symptoms}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                      apt.status === 'With Doctor' ? 'bg-amber-100 text-amber-800' :
                      apt.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                      apt.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
                      apt.status === 'Rescheduled' ? 'bg-purple-100 text-purple-800' :
                      'bg-sky-100 text-sky-800'
                    }`}>
                      {apt.status}
                    </span>

                    <Link
                      to={`/live-queue?appointmentId=${apt._id}`}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      Track Queue
                    </Link>

                    {apt.status !== 'Completed' && apt.status !== 'Cancelled' && (
                      <Link
                        to={`/reschedule?appointmentId=${apt._id}`}
                        className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold"
                      >
                        Reschedule
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
