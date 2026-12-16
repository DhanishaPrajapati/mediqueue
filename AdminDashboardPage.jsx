import React, { useState, useEffect } from 'react';
import { adminService, hospitalService } from '../services/api';
import StatCard from '../components/StatCard';
import { 
  Users, 
  Calendar, 
  Clock, 
  Activity, 
  UserPlus, 
  Trash2, 
  Settings, 
  CheckCircle2, 
  AlertCircle,
  Building2,
  Stethoscope,
  Volume2
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    todayAppointments: 0,
    activeQueues: 0,
    averageWaitingTime: 15,
    doctorsActive: 0
  });

  const [queues, setQueues] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [configModalQueue, setConfigModalQueue] = useState(null);
  const [alertMsg, setAlertMsg] = useState('');

  // Add Patient Form State
  const [newPatient, setNewPatient] = useState({
    patientName: '',
    phone: '',
    doctorId: '',
    symptoms: 'Walk-in Registration'
  });

  // Wait Time Config State
  const [avgTimeConfig, setAvgTimeConfig] = useState('12');
  const [doctorStatusConfig, setDoctorStatusConfig] = useState('Available');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadAdminData();
    const interval = setInterval(loadAdminData, 8000);
    return () => clearInterval(interval);
  }, []);

  const loadAdminData = async () => {
    try {
      const [statsRes, queuesRes, docsRes] = await Promise.all([
        adminService.getStats(),
        adminService.getQueues(today),
        hospitalService.searchDoctors({})
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (queuesRes.data.success) setQueues(queuesRes.data.queues);
      if (docsRes.data.success) {
        setDoctors(docsRes.data.doctors);
        if (!newPatient.doctorId && docsRes.data.doctors.length > 0) {
          setNewPatient(prev => ({ ...prev, doctorId: docsRes.data.doctors[0]._id }));
        }
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    if (!newPatient.patientName || !newPatient.doctorId) return;

    try {
      const res = await adminService.addPatient(newPatient);
      if (res.data.success) {
        setAlertMsg(res.data.message);
        setModalOpen(false);
        setNewPatient({ patientName: '', phone: '', doctorId: doctors[0]?._id || '', symptoms: 'Walk-in Consultation' });
        await loadAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemovePatient = async (doctorId, tokenNumber) => {
    if (!window.confirm(`Are you sure you want to remove Token #${tokenNumber} from this queue?`)) return;

    try {
      const res = await adminService.removePatient({ doctorId, tokenNumber });
      if (res.data.success) {
        setAlertMsg(res.data.message);
        await loadAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenConfigModal = (queue) => {
    setConfigModalQueue(queue);
    setAvgTimeConfig(queue.averageConsultationTime || 12);
    setDoctorStatusConfig(queue.doctorStatus || 'Available');
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!configModalQueue) return;

    try {
      const res = await adminService.updateWaitTimeConfig({
        doctorId: configModalQueue.doctor?._id,
        averageConsultationTime: Number(avgTimeConfig),
        doctorStatus: doctorStatusConfig
      });

      if (res.data.success) {
        setAlertMsg('Queue wait-time configuration updated!');
        setConfigModalQueue(null);
        await loadAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold mb-1">
              <span>Hospital Administrative Command</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Hospital Operations & Queue Administration
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Live hospital OPD flow telemetry, consultation capacity, and queue oversight
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-tealbrand-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-brand-500/20 hover:opacity-95 transition-all self-start sm:self-center"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Walk-in to Queue</span>
          </button>
        </div>

        {/* Feedback Alert */}
        {alertMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{alertMsg}</span>
            </div>
            <button onClick={() => setAlertMsg('')} className="text-emerald-600 text-xs hover:underline">Dismiss</button>
          </div>
        )}

        {/* 5 Required Metric Counters */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard
            title="Total Patients"
            value={stats.totalPatients}
            subtitle="Registered in system"
            icon={Users}
            color="brand"
          />
          <StatCard
            title="Today's Bookings"
            value={stats.todayAppointments}
            subtitle="Appointments for today"
            icon={Calendar}
            color="teal"
          />
          <StatCard
            title="Active Queues"
            value={stats.activeQueues}
            subtitle="Outpatient lines running"
            icon={Activity}
            color="purple"
          />
          <StatCard
            title="Avg. Waiting Time"
            value={`${stats.averageWaitingTime}m`}
            subtitle="Estimated patient wait"
            icon={Clock}
            color="amber"
          />
          <StatCard
            title="Active Doctors"
            value={stats.doctorsActive}
            subtitle="Currently on duty"
            icon={Stethoscope}
            color="emerald"
          />
        </div>

        {/* Queue Management Master Table */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Outpatient Department Queue Telemetry</h3>
              <p className="text-xs text-slate-500">Live active queues across hospital consultation rooms</p>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {queues.length} Active OPDs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 rounded-l-xl">Doctor</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Current Patient</th>
                  <th className="py-3 px-4">Patients Waiting</th>
                  <th className="py-3 px-4">Estimated Wait Time</th>
                  <th className="py-3 px-4">Doctor Status</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Queue Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {queues.map((q) => {
                  const waitingCount = q.activeQueue?.filter(p => p.status === 'Waiting').length || 0;
                  const estimatedWait = waitingCount * (q.averageConsultationTime || 12);
                  const currentPat = q.currentPatient?.patientName || (q.currentToken > 0 ? `Token #${q.currentToken}` : 'Ready for next');

                  return (
                    <tr key={q._id} className="hover:bg-slate-50/50">
                      <td className="py-4 px-4 font-bold text-slate-900">
                        {q.doctor?.user?.name || 'Dr. Attending'}
                      </td>
                      <td className="py-4 px-4 font-semibold text-brand-700">
                        {q.department?.name || 'General OPD'}
                      </td>
                      <td className="py-4 px-4">
                        <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-1 rounded-lg font-bold">
                          {currentPat}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-black text-slate-900">
                        {waitingCount} in line
                      </td>
                      <td className="py-4 px-4 font-bold text-brand-600">
                        ~{estimatedWait} mins
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                          q.doctorStatus === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                          q.doctorStatus === 'Busy' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {q.doctorStatus || 'Available'}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenConfigModal(q)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                          title="Tune doctor consultation time and status"
                        >
                          Config
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Add Walk-in Patient to Queue */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-scale-up">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Add Walk-in Patient to Queue</h3>
                <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg">×</button>
              </div>

              <form onSubmit={handleAddPatient} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Patient Name</label>
                  <input
                    type="text"
                    required
                    value={newPatient.patientName}
                    onChange={(e) => setNewPatient({ ...newPatient, patientName: e.target.value })}
                    placeholder="e.g. Robert Smith"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={newPatient.phone}
                    onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Assign to Doctor</label>
                  <select
                    value={newPatient.doctorId}
                    onChange={(e) => setNewPatient({ ...newPatient, doctorId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {doctors.map(d => (
                      <option key={d._id} value={d._id}>
                        {d.user?.name} ({d.department?.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm"
                  >
                    Enroll & Assign Token
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Queue Wait-Time & Doctor Status Configuration */}
        {configModalQueue && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  Update Queue Settings: {configModalQueue.doctor?.user?.name}
                </h3>
                <button onClick={() => setConfigModalQueue(null)} className="text-slate-400 hover:text-slate-600 text-lg">×</button>
              </div>

              <form onSubmit={handleSaveConfig} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Doctor Status
                  </label>
                  <select
                    value={doctorStatusConfig}
                    onChange={(e) => setDoctorStatusConfig(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="Available">Available (Standard pace)</option>
                    <option value="Busy">Busy (+5 min buffer)</option>
                    <option value="On Break">On Break (+15 min break pause)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Average Consultation Time (Minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="60"
                    value={avgTimeConfig}
                    onChange={(e) => setAvgTimeConfig(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Updates live calculation for all waiting patients.</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfigModalQueue(null)}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
