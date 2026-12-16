import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { hospitalService } from '../services/api';
import { 
  Search, 
  Filter, 
  Calendar, 
  Building2, 
  Stethoscope, 
  Star, 
  Clock, 
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export default function DoctorSearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedDepartment, setSelectedDepartment] = useState(searchParams.get('department') || 'all');
  const [selectedHospital, setSelectedHospital] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFilters();
  }, []);

  useEffect(() => {
    performSearch();
  }, [searchQuery, selectedDepartment, selectedHospital, selectedDate]);

  const loadFilters = async () => {
    try {
      const [hospRes, deptRes] = await Promise.all([
        hospitalService.getHospitals(),
        hospitalService.getDepartments()
      ]);
      if (hospRes.data.success) setHospitals(hospRes.data.hospitals);
      if (deptRes.data.success) setDepartments(deptRes.data.departments);
    } catch (err) {
      console.error('Failed to load filters:', err);
    }
  };

  const performSearch = async () => {
    setLoading(true);
    try {
      const res = await hospitalService.searchDoctors({
        search: searchQuery,
        department: selectedDepartment,
        hospital: selectedHospital,
        date: selectedDate
      });
      if (res.data.success) {
        setDoctors(res.data.doctors);
      }
    } catch (err) {
      console.error('Doctor search failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookDoctor = (doctorId, deptId, hospId) => {
    navigate(`/appointments?doctorId=${doctorId}&departmentId=${deptId}&hospitalId=${hospId}&date=${selectedDate}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Title Header */}
        <div className="text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
            Clinical Directory & Availability
          </span>
          <h1 className="text-3xl font-black text-slate-900 mt-2">Find a Doctor & Book Slot</h1>
          <p className="text-sm text-slate-500 mt-1">
            Search top specialists by name, clinical department, hospital location, and consultation date.
          </p>
        </div>

        {/* Search & Filter Controls Card */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Search Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Doctor Name / Specialization
              </label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. Dr. Sarah, Hematology..."
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Department Dropdown */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Department
              </label>
              <div className="relative">
                <Stethoscope className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                >
                  <option value="all">All Departments</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>{dept.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Hospital Dropdown */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Hospital
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
                <select
                  value={selectedHospital}
                  onChange={(e) => setSelectedHospital(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                >
                  <option value="all">All Hospitals</option>
                  {hospitals.map((hosp) => (
                    <option key={hosp._id} value={hosp._id}>{hosp.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Date Picker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Consultation Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>
            </div>

          </div>
        </div>

        {/* Doctor Results Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
              Available Practitioners ({doctors.length})
            </h2>
            <span className="text-xs text-slate-400">Showing realtime queue capacities</span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-slate-400 font-medium">Searching doctor schedules...</div>
          ) : doctors.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
              <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No doctors matched your criteria</h3>
              <p className="text-xs text-slate-500">Try selecting "All Departments" or changing your consultation date.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-brand-300 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    
                    {/* Top Row: Doctor Name & Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-tealbrand-500 text-white flex items-center justify-center font-bold text-base shadow-sm">
                          {doc.user?.name?.split(' ')?.[1]?.[0] || 'Dr'}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-base leading-tight">
                            {doc.user?.name}
                          </h3>
                          <span className="text-xs text-brand-700 font-semibold block mt-0.5">
                            {doc.specialization}
                          </span>
                        </div>
                      </div>

                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 ${
                        doc.status === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                        doc.status === 'Busy' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {doc.status}
                      </span>
                    </div>

                    {/* Metadata Badges */}
                    <div className="space-y-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{doc.hospital?.name} • {doc.department?.name}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Avg {doc.averageConsultationTime || 12} mins/patient</span>
                        </span>
                        <span className="font-bold text-slate-700">Fee: ${doc.consultationFee}</span>
                      </div>
                    </div>

                    {/* Slot Availability Banner */}
                    <div className="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Slots on {selectedDate}:</span>
                      <strong className="text-emerald-700 font-bold">
                        {doc.availableSlotsCount} slots available
                      </strong>
                    </div>

                  </div>

                  {/* Booking CTA Button */}
                  <div className="pt-5 mt-4 border-t border-slate-100">
                    <button
                      onClick={() => handleBookDoctor(doc._id, doc.department?._id, doc.hospital?._id)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-tealbrand-600 hover:from-brand-700 hover:to-tealbrand-700 text-white font-bold text-xs shadow-sm shadow-brand-500/20 transition-all transform active:scale-95"
                    >
                      <span>Book Appointment</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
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
