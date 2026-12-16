import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { hospitalService, appointmentService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  Stethoscope, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  AlertCircle,
  Sparkles,
  Ticket
} from 'lucide-react';

export default function AppointmentBookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Selection States
  const [selectedHospital, setSelectedHospital] = useState(searchParams.get('hospitalId') || '');
  const [selectedDepartment, setSelectedDepartment] = useState(searchParams.get('departmentId') || '');
  const [selectedDoctor, setSelectedDoctor] = useState(searchParams.get('doctorId') || '');
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [symptoms, setSymptoms] = useState('');

  // Data lists
  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  useEffect(() => {
    loadHospitals();
  }, []);

  useEffect(() => {
    if (selectedHospital) {
      loadDepartments(selectedHospital);
    }
  }, [selectedHospital]);

  useEffect(() => {
    if (selectedDepartment) {
      loadDoctors(selectedDepartment, selectedHospital);
    }
  }, [selectedDepartment, selectedHospital]);

  const loadHospitals = async () => {
    try {
      const res = await hospitalService.getHospitals();
      if (res.data.success) {
        setHospitals(res.data.hospitals);
        if (!selectedHospital && res.data.hospitals.length > 0) {
          setSelectedHospital(res.data.hospitals[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadDepartments = async (hospId) => {
    try {
      const res = await hospitalService.getDepartments(hospId);
      if (res.data.success) {
        setDepartments(res.data.departments);
        if (!selectedDepartment && res.data.departments.length > 0) {
          setSelectedDepartment(res.data.departments[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadDoctors = async (deptId, hospId) => {
    try {
      const res = await hospitalService.searchDoctors({ department: deptId, hospital: hospId });
      if (res.data.success) {
        setDoctors(res.data.doctors);
        if (!selectedDoctor && res.data.doctors.length > 0) {
          setSelectedDoctor(res.data.doctors[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const currentDoctorObj = doctors.find(d => d._id === selectedDoctor);
  const availableSlots = currentDoctorObj?.slots || [
    '09:00 AM', '09:20 AM', '09:40 AM',
    '10:00 AM', '10:20 AM', '10:40 AM',
    '11:00 AM', '11:20 AM', '11:40 AM',
    '02:00 PM', '02:20 PM', '02:40 PM',
    '03:00 PM', '03:20 PM', '03:40 PM'
  ];

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setError('');

    if (!isAuthenticated) {
      navigate('/login?redirect=/appointments');
      return;
    }

    if (!selectedHospital || !selectedDepartment || !selectedDoctor || !selectedSlot) {
      setError('Please select hospital, department, doctor, and an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await appointmentService.createAppointment({
        hospitalId: selectedHospital,
        departmentId: selectedDepartment,
        doctorId: selectedDoctor,
        date: selectedDate,
        slotTime: selectedSlot,
        symptoms: symptoms || 'General Medical Consultation'
      });

      if (res.data.success) {
        setBookingSuccess(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Appointment booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Success Screen
  if (bookingSuccess) {
    const { appointment, prediction } = bookingSuccess;
    return (
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-lg w-full bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-slate-200/80 text-center space-y-6 animate-fade-in">
          <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              Booking Confirmed & Live Queue Enqueued
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              Appointment Scheduled!
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Your appointment is recorded in the hospital's live outpatient queue.
            </p>
          </div>

          {/* Token Card */}
          <div className="bg-gradient-to-br from-brand-600 to-tealbrand-600 text-white rounded-2xl p-6 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-white/20">
              <span className="text-xs text-brand-100 uppercase tracking-wider font-semibold">OPD Token Pass</span>
              <Ticket className="w-5 h-5 text-tealbrand-200" />
            </div>

            <div className="my-4">
              <div className="text-4xl font-black">Token #{appointment?.tokenNumber}</div>
              <div className="text-xs text-brand-100 mt-1">Dr. {appointment?.doctor?.user?.name || 'Physician'} • {appointment?.department?.name}</div>
            </div>

            <div className="pt-3 border-t border-white/20 grid grid-cols-2 text-xs">
              <div className="text-left">
                <span className="text-brand-100 block">Date & Slot</span>
                <strong>{appointment?.date} ({appointment?.slotTime})</strong>
              </div>
              <div className="text-right">
                <span className="text-brand-100 block">Est. Wait Time</span>
                <strong className="text-tealbrand-200">~{prediction?.estimatedMinutes || appointment?.estimatedWaitMinutes} mins</strong>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={`/live-queue?appointmentId=${appointment?._id}`}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Track Visual Live Queue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/dashboard"
              className="py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm transition-all"
            >
              Patient Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
            Standard OPD Booking Workflow
          </span>
          <h1 className="text-3xl font-black text-slate-900 mt-2">Book Doctor Appointment</h1>
          <p className="text-sm text-slate-500 mt-1">
            Follow the 5-step guided booking flow to reserve your slot and generate an automated queue token.
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleConfirmBooking} className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-8">
          
          {/* Step 1: Select Hospital */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">1</span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Select Hospital Facility</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {hospitals.map((hosp) => (
                <div
                  key={hosp._id}
                  onClick={() => setSelectedHospital(hosp._id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    selectedHospital === hosp._id
                      ? 'border-brand-600 bg-brand-50/50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-slate-900 text-sm">{hosp.name}</div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>{hosp.address}, {hosp.city}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Select Department */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">2</span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Select Clinical Department</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {departments.map((dept) => (
                <div
                  key={dept._id}
                  onClick={() => setSelectedDepartment(dept._id)}
                  className={`p-3 rounded-2xl border cursor-pointer text-center transition-all ${
                    selectedDepartment === dept._id
                      ? 'border-brand-600 bg-brand-50 text-brand-900 font-bold shadow-xs'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs sm:text-sm block truncate">{dept.name}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{dept.code || 'DEPT'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step 3: Select Doctor */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">3</span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Select Specialist Doctor</h3>
            </div>
            {doctors.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No doctors currently registered for this department.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {doctors.map((doc) => (
                  <div
                    key={doc._id}
                    onClick={() => setSelectedDoctor(doc._id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      selectedDoctor === doc._id
                        ? 'border-brand-600 bg-brand-50/50 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">{doc.user?.name}</span>
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">{doc.status}</span>
                    </div>
                    <div className="text-xs text-brand-700 font-medium mt-0.5">{doc.specialization}</div>
                    <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                      <span>Room: {doc.roomNumber}</span>
                      <span className="font-semibold text-slate-700">${doc.consultationFee} fee</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Step 4: Select Date & Available Slot */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">4</span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Consultation Date & Slot</h3>
            </div>

            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Appointment Date</label>
              <input
                type="date"
                required
                value={selectedDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">Available Time Slots</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all ${
                      selectedSlot === slot
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 5: Symptoms & Confirmation */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">5</span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Reason for Visit / Symptoms</h3>
            </div>
            <textarea
              rows={2}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Briefly state symptoms or health concerns (e.g. Routine checkup, blood tests review)..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Selected: <strong className="text-slate-800">{selectedSlot || 'No slot selected'}</strong> on <strong className="text-slate-800">{selectedDate}</strong>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="py-3 px-6 rounded-xl bg-gradient-to-r from-brand-600 to-tealbrand-600 hover:from-brand-700 hover:to-tealbrand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <span>Confirm & Generate Queue Token</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
