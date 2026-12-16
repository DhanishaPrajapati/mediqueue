import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { appointmentService } from '../services/api';
import { 
  RotateCcw, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Building2,
  Stethoscope
} from 'lucide-react';

export default function ReschedulePage() {
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get('appointmentId');
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newSlot, setNewSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [rescheduleResult, setRescheduleResult] = useState(null);

  useEffect(() => {
    if (appointmentId) {
      loadAppointment(appointmentId);
    } else {
      setError('No appointment ID provided.');
      setLoading(false);
    }
  }, [appointmentId]);

  const loadAppointment = async (id) => {
    try {
      const res = await appointmentService.getAppointmentById(id);
      if (res.data.success) {
        setAppointment(res.data.appointment);
        setNewDate(res.data.appointment.date);
      }
    } catch (err) {
      setError('Failed to fetch appointment details');
    } finally {
      setLoading(false);
    }
  };

  const availableSlots = [
    '09:00 AM', '09:20 AM', '09:40 AM',
    '10:00 AM', '10:20 AM', '10:40 AM',
    '11:00 AM', '11:20 AM', '11:40 AM',
    '02:00 PM', '02:20 PM', '02:40 PM',
    '03:00 PM', '03:20 PM', '03:40 PM'
  ];

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!newDate || !newSlot) {
      setError('Please select both a new date and a new time slot.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await appointmentService.rescheduleAppointment(appointmentId, {
        newDate,
        newSlotTime: newSlot
      });

      if (res.data.success) {
        setRescheduleResult(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reschedule appointment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400">
        Loading appointment data...
      </div>
    );
  }

  if (rescheduleResult) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 bg-slate-50">
        <div className="max-w-lg w-full bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-slate-200/80 text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-tealbrand-100 text-tealbrand-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-tealbrand-800 bg-tealbrand-50 px-3 py-1 rounded-full">
              Rescheduled Successfully
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-2">
              New Slot Confirmed
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Your appointment and live queue token have been updated.
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left space-y-2 text-xs text-slate-700">
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor:</span>
              <strong className="text-slate-900">Dr. {rescheduleResult.appointment?.doctor?.user?.name || 'Physician'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">New Date & Time:</span>
              <strong className="text-slate-900">{rescheduleResult.appointment?.date} ({rescheduleResult.appointment?.slotTime})</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">New Token Number:</span>
              <strong className="text-brand-600 font-black">#{rescheduleResult.appointment?.tokenNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">New Queue Position:</span>
              <strong className="text-brand-600 font-bold">#{rescheduleResult.newQueuePosition} in line</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Estimated Waiting Time:</span>
              <strong className="text-brand-600 font-bold">~{rescheduleResult.estimatedWaitMinutes} mins</strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={`/live-queue?appointmentId=${rescheduleResult.appointment?._id}`}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-tealbrand-600 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>View Updated Live Queue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/dashboard"
              className="py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
            Appointment Modification
          </span>
          <h1 className="text-3xl font-black text-slate-900 mt-2">Reschedule Appointment</h1>
          <p className="text-sm text-slate-500 mt-1">
            Choose a new date and convenient time slot. Your queue position will automatically recalculate.
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Current Details */}
        {appointment && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Current Booking:</span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div>
                <div className="font-extrabold text-slate-900 text-base">
                  Dr. {appointment.doctor?.user?.name || 'Physician'}
                </div>
                <div className="text-xs text-slate-500">
                  {appointment.department?.name} • {appointment.hospital?.name}
                </div>
              </div>
              <div className="text-xs sm:text-right bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-slate-400 block">Existing Slot</span>
                <strong className="text-slate-800">{appointment.date} at {appointment.slotTime}</strong>
              </div>
            </div>
          </div>
        )}

        {/* Reschedule Form */}
        <form onSubmit={handleReschedule} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select New Consultation Date
            </label>
            <input
              type="date"
              required
              value={newDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select New Available Slot
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setNewSlot(slot)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    newSlot === slot
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              New: <strong className="text-slate-800">{newSlot || 'Select slot'}</strong> on <strong className="text-slate-800">{newDate}</strong>
            </span>

            <button
              type="submit"
              disabled={submitting || !newSlot}
              className="py-3 px-6 rounded-xl bg-gradient-to-r from-brand-600 to-tealbrand-600 hover:from-brand-700 hover:to-tealbrand-700 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" />
                  <span>Confirm Reschedule</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
